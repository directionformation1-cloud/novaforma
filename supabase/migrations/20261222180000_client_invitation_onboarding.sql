-- Secure client approval, Auth invitation and company onboarding lifecycle.

alter table public.account_requests
  drop constraint if exists account_requests_id_fkey;

alter table public.account_requests
  alter column id set default gen_random_uuid(),
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null,
  add column if not exists invitation_sent_at timestamptz,
  add column if not exists invitation_accepted_at timestamptz,
  add column if not exists invitation_last_sent_at timestamptz,
  add column if not exists invitation_attempts integer not null default 0,
  add column if not exists invitation_error text;

-- Historical requests used the Auth user id as their primary key.
update public.account_requests r
set auth_user_id = r.id
where r.auth_user_id is null
  and exists (select 1 from auth.users u where u.id = r.id);

alter table public.account_requests
  drop constraint if exists account_requests_status_check;
alter table public.account_requests
  add constraint account_requests_status_check
  check (status in ('pending', 'approved', 'invited', 'active', 'rejected', 'suspended'));

create unique index if not exists account_requests_auth_user_unique
  on public.account_requests (auth_user_id) where auth_user_id is not null;
create unique index if not exists account_requests_email_unique
  on public.account_requests (lower(trim(email)));

alter table public.organizations
  add column if not exists postal_code text,
  add column if not exists city text;

alter table public.organization_settings
  add column if not exists postal_code text not null default '',
  add column if not exists city text not null default '';

alter table public.platform_audit_events
  drop constraint if exists platform_audit_events_action_check;
alter table public.platform_audit_events
  add constraint platform_audit_events_action_check
  check (action in ('approved', 'invited', 'invitation_resent', 'invitation_accepted', 'rejected', 'suspended', 'reactivated'));

-- Access to organization data is only active after onboarding has completed.
create or replace function private.account_is_active(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select r.status = 'active'
      and r.onboarding_completed_at is not null
      and r.organization_id is not null
    from public.account_requests r
    where r.auth_user_id = target_user_id
  ), false);
$$;

create or replace function private.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select p.is_platform_admin
      and coalesce(r.status not in ('suspended', 'rejected'), true)
    from public.profiles p
    left join public.account_requests r on r.auth_user_id = p.id
    where p.id = (select auth.uid())
  ), false);
$$;

create or replace function public.current_user_is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_platform_admin();
$$;

-- An invited Auth user is linked to the pre-existing request by normalized email.
-- A direct Auth signup remains pending, but never provisions a company.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.account_requests;
  requested_full_name text;
  requested_organization_name text;
begin
  select * into request_row
  from public.account_requests
  where lower(trim(email)) = lower(trim(coalesce(new.email, '')))
  for update;

  requested_full_name := coalesce(
    nullif(trim(request_row.full_name), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );
  requested_organization_name := coalesce(
    nullif(trim(request_row.organization_name), ''),
    nullif(trim(new.raw_user_meta_data ->> 'organization_name'), ''),
    'Organisation à configurer'
  );

  insert into public.profiles (id, email, full_name, phone, is_platform_admin)
  values (
    new.id,
    coalesce(new.email, ''),
    requested_full_name,
    coalesce(request_row.phone, nullif(trim(new.raw_user_meta_data ->> 'phone'), '')),
    false
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = excluded.full_name,
    phone = coalesce(excluded.phone, public.profiles.phone),
    updated_at = now();

  if request_row.id is not null then
    if request_row.auth_user_id is not null and request_row.auth_user_id <> new.id then
      raise exception 'Cette adresse e-mail est déjà associée à un autre compte.';
    end if;
    update public.account_requests
    set auth_user_id = new.id,
        email_verified_at = coalesce(email_verified_at, new.email_confirmed_at),
        updated_at = now()
    where id = request_row.id;
  else
    insert into public.account_requests (
      id, auth_user_id, email, full_name, organization_name, phone, status, email_verified_at
    ) values (
      new.id, new.id, coalesce(new.email, ''), requested_full_name,
      requested_organization_name, nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
      'pending', new.email_confirmed_at
    );
  end if;

  return new;
end;
$$;

create or replace function public.sync_account_email_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is distinct from old.email_confirmed_at then
    update public.account_requests
    set email_verified_at = new.email_confirmed_at, updated_at = now()
    where auth_user_id = new.id;
  end if;
  return new;
end;
$$;

-- Approval is a database decision. The Edge Function calls this with the
-- administrator's JWT before performing any privileged Auth operation.
create or replace function public.approve_account_request(p_request_id uuid)
returns public.account_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.account_requests;
  previous_status text;
begin
  if not private.is_platform_admin() then
    raise exception 'Seul un administrateur de plateforme peut approuver un compte.';
  end if;

  select * into request_row
  from public.account_requests
  where id = p_request_id
  for update;

  if not found then raise exception 'Demande de compte introuvable.'; end if;
  if request_row.status not in ('pending', 'rejected') then
    raise exception 'Cette demande a déjà été traitée.';
  end if;
  previous_status := request_row.status;

  update public.account_requests
  set status = 'approved',
      reviewed_by = (select auth.uid()),
      reviewed_at = now(),
      rejection_reason = null,
      suspension_reason = null,
      invitation_error = null,
      updated_at = now()
  where id = p_request_id
  returning * into request_row;

  insert into public.platform_audit_events
    (request_id, actor_id, action, previous_status, new_status)
  values (p_request_id, (select auth.uid()), 'approved', previous_status, 'approved');

  return request_row;
end;
$$;

-- These helpers are deliberately callable only with the service-role key used
-- inside the invitation Edge Function.
create or replace function public.find_auth_user_id_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from auth.users
  where lower(email) = lower(trim(p_email))
  limit 1;
$$;

create or replace function public.record_account_invitation(
  p_request_id uuid,
  p_auth_user_id uuid,
  p_actor_id uuid,
  p_is_resend boolean default false
)
returns public.account_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.account_requests;
  previous_status text;
begin
  if not exists (
    select 1
    from public.profiles p
    left join public.account_requests r on r.auth_user_id = p.id
    where p.id = p_actor_id and p.is_platform_admin
      and coalesce(r.status not in ('suspended', 'rejected'), true)
  ) then
    raise exception 'Administrateur de plateforme invalide.';
  end if;

  select * into request_row from public.account_requests
  where id = p_request_id for update;
  if not found then raise exception 'Demande de compte introuvable.'; end if;
  if request_row.status not in ('approved', 'invited') then
    raise exception 'Cette demande ne peut pas être invitée dans son état actuel.';
  end if;
  if request_row.auth_user_id is not null and request_row.auth_user_id <> p_auth_user_id then
    raise exception 'Cette demande est déjà associée à un autre compte.';
  end if;
  previous_status := request_row.status;

  update public.account_requests
  set auth_user_id = p_auth_user_id,
      status = 'invited',
      invitation_sent_at = coalesce(invitation_sent_at, now()),
      invitation_last_sent_at = now(),
      invitation_attempts = invitation_attempts + 1,
      invitation_error = null,
      updated_at = now()
  where id = p_request_id
  returning * into request_row;

  insert into public.platform_audit_events
    (request_id, actor_id, action, previous_status, new_status)
  values (
    p_request_id, p_actor_id,
    case when p_is_resend then 'invitation_resent' else 'invited' end,
    previous_status, 'invited'
  );
  return request_row;
end;
$$;

create or replace function public.record_account_invitation_error(
  p_request_id uuid,
  p_actor_id uuid,
  p_error text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.profiles p
    left join public.account_requests r on r.auth_user_id = p.id
    where p.id = p_actor_id and p.is_platform_admin
      and coalesce(r.status not in ('suspended', 'rejected'), true)
  ) then
    raise exception 'Administrateur de plateforme invalide.';
  end if;
  update public.account_requests
  set invitation_attempts = invitation_attempts + 1,
      invitation_error = left(coalesce(p_error, 'Erreur d’invitation'), 500),
      updated_at = now()
  where id = p_request_id;
end;
$$;

create or replace function public.accept_account_invitation()
returns public.account_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  requester uuid := (select auth.uid());
  request_row public.account_requests;
begin
  if requester is null then raise exception 'Authentification requise.'; end if;
  select * into request_row from public.account_requests
  where auth_user_id = requester for update;
  if not found then raise exception 'Invitation introuvable pour ce compte.'; end if;
  if request_row.status = 'approved' and request_row.invitation_accepted_at is not null then
    return request_row;
  end if;
  if request_row.status <> 'invited' then
    raise exception 'Cette invitation est expirée, révoquée ou déjà utilisée.';
  end if;

  update public.account_requests
  set status = 'approved',
      invitation_accepted_at = now(),
      email_verified_at = coalesce(email_verified_at, now()),
      invitation_error = null,
      updated_at = now()
  where id = request_row.id
  returning * into request_row;

  insert into public.platform_audit_events
    (request_id, actor_id, action, previous_status, new_status)
  values (request_row.id, requester, 'invitation_accepted', 'invited', 'approved');
  return request_row;
end;
$$;

-- Prevent duplicate legal entities even on installations that already contain
-- historical duplicates. Existing rows are preserved; all new writes are safe.
create or replace function private.prevent_duplicate_organization()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  normalized_siret text := nullif(regexp_replace(coalesce(new.siret, ''), '\s', '', 'g'), '');
  normalized_name text := lower(trim(coalesce(new.legal_name, new.name, '')));
begin
  if normalized_siret is not null then
    perform pg_advisory_xact_lock(hashtextextended('siret:' || normalized_siret, 0));
    if exists (
      select 1 from public.organizations o
      where nullif(regexp_replace(coalesce(o.siret, ''), '\s', '', 'g'), '') = normalized_siret
        and o.id is distinct from new.id
    ) then raise exception 'Une entreprise avec ce SIRET existe déjà.'; end if;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('company:' || normalized_name, 0));
  if exists (
    select 1 from public.organizations o
    where lower(trim(coalesce(o.legal_name, o.name))) = normalized_name
      and o.id is distinct from new.id
  ) then raise exception 'Une entreprise avec ce nom existe déjà.'; end if;
  return new;
end;
$$;

drop trigger if exists prevent_duplicate_organization on public.organizations;
create trigger prevent_duplicate_organization
  before insert or update of siret, legal_name, name on public.organizations
  for each row execute function private.prevent_duplicate_organization();

create or replace function public.complete_organization_onboarding(p_organization jsonb)
returns public.organizations
language plpgsql
security definer
set search_path = ''
as $$
declare
  requester uuid := (select auth.uid());
  request_row public.account_requests;
  organization_row public.organizations;
  requested_name text;
  requested_activity text;
  requested_siret text;
  requested_address text;
  requested_postal_code text;
  requested_city text;
  requested_director text;
  requested_phone text;
  requested_email text;
  requested_catalog_public boolean;
begin
  if requester is null then raise exception 'Authentification requise.'; end if;
  select * into request_row from public.account_requests
  where auth_user_id = requester for update;
  if not found or request_row.status <> 'approved' or request_row.invitation_accepted_at is null then
    raise exception 'Vous devez accepter votre invitation avant la configuration.';
  end if;
  if request_row.onboarding_completed_at is not null
     or exists (select 1 from public.organization_members where user_id = requester) then
    raise exception 'Une entreprise est déjà associée à ce compte.';
  end if;

  requested_name := nullif(trim(p_organization ->> 'legal_name'), '');
  requested_activity := coalesce(nullif(trim(p_organization ->> 'activity_type'), ''), 'organisme_formation');
  requested_siret := nullif(regexp_replace(coalesce(p_organization ->> 'siret', ''), '\s', '', 'g'), '');
  requested_address := nullif(trim(p_organization ->> 'address'), '');
  requested_postal_code := nullif(regexp_replace(coalesce(p_organization ->> 'postal_code', ''), '\s', '', 'g'), '');
  requested_city := nullif(trim(p_organization ->> 'city'), '');
  requested_director := nullif(trim(p_organization ->> 'director_name'), '');
  requested_phone := nullif(trim(p_organization ->> 'phone'), '');
  requested_email := lower(nullif(trim(p_organization ->> 'email'), ''));
  requested_catalog_public := coalesce((p_organization ->> 'catalog_public')::boolean, false);

  if requested_name is null then raise exception 'Le nom de l’entreprise est obligatoire.'; end if;
  if requested_siret is null or requested_siret !~ '^[0-9]{14}$' then raise exception 'Le SIRET doit contenir 14 chiffres.'; end if;
  if requested_address is null then raise exception 'L’adresse est obligatoire.'; end if;
  if requested_postal_code is null or requested_postal_code !~ '^[0-9]{5}$' then raise exception 'Le code postal doit contenir 5 chiffres.'; end if;
  if requested_city is null then raise exception 'La ville est obligatoire.'; end if;
  if requested_director is null then raise exception 'Le nom du responsable est obligatoire.'; end if;
  if requested_phone is null then raise exception 'Le téléphone est obligatoire.'; end if;
  if requested_email is null or requested_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'L’e-mail professionnel est invalide.'; end if;
  if requested_activity not in ('organisme_formation', 'cfa', 'organisme_formation_cfa') then
    raise exception 'Sélectionnez une activité prise en charge.';
  end if;

  insert into public.organizations (
    name, legal_name, activity_type, siret, nda, uai, address, postal_code, city, email, phone,
    legal_form, naf_code, director_name, director_title, pedagogical_contact,
    quality_contact, disability_contact, billing_email, vat_status, vat_rate,
    invoice_prefix, quote_prefix, website, catalog_public,
    created_by, onboarding_status, configured_at
  ) values (
    coalesce(nullif(trim(p_organization ->> 'display_name'), ''), requested_name),
    requested_name, requested_activity, requested_siret,
    nullif(trim(p_organization ->> 'nda'), ''), nullif(trim(p_organization ->> 'uai'), ''),
    requested_address, requested_postal_code, requested_city, requested_email, requested_phone,
    nullif(trim(p_organization ->> 'legal_form'), ''), nullif(trim(p_organization ->> 'naf_code'), ''),
    requested_director, nullif(trim(p_organization ->> 'director_title'), ''),
    nullif(trim(p_organization ->> 'pedagogical_contact'), ''),
    nullif(trim(p_organization ->> 'quality_contact'), ''),
    nullif(trim(p_organization ->> 'disability_contact'), ''),
    coalesce(nullif(trim(p_organization ->> 'billing_email'), ''), requested_email),
    nullif(trim(p_organization ->> 'vat_status'), ''), nullif(p_organization ->> 'vat_rate', '')::numeric,
    coalesce(nullif(upper(trim(p_organization ->> 'invoice_prefix')), ''), 'FA'),
    coalesce(nullif(upper(trim(p_organization ->> 'quote_prefix')), ''), 'DV'),
    nullif(trim(p_organization ->> 'website'), ''), requested_catalog_public,
    requester, 'active', now()
  ) returning * into organization_row;

  insert into public.organization_members (organization_id, user_id, role)
  values (organization_row.id, requester, 'owner');

  insert into public.organization_settings (
    organization_id, legal_name, siret, nda, uai, address, postal_code, city, email, phone,
    quality_contact, disability_contact, invoice_prefix, quote_prefix,
    activity_type, legal_form, naf_code, director_name, director_title,
    pedagogical_contact, billing_email, vat_status, vat_rate, website, catalog_public
  ) values (
    organization_row.id, requested_name, requested_siret,
    coalesce(organization_row.nda, ''), coalesce(organization_row.uai, ''),
    requested_address, requested_postal_code, requested_city, requested_email, requested_phone,
    coalesce(organization_row.quality_contact, ''), coalesce(organization_row.disability_contact, ''),
    organization_row.invoice_prefix, organization_row.quote_prefix, requested_activity,
    coalesce(organization_row.legal_form, ''), coalesce(organization_row.naf_code, ''),
    requested_director, coalesce(organization_row.director_title, ''),
    coalesce(organization_row.pedagogical_contact, ''), coalesce(organization_row.billing_email, ''),
    organization_row.vat_status, organization_row.vat_rate,
    coalesce(organization_row.website, ''), requested_catalog_public
  );

  update public.account_requests
  set status = 'active', organization_id = organization_row.id,
      onboarding_completed_at = now(), updated_at = now()
  where id = request_row.id;

  insert into public.audit_entries (organization_id, action, actor, occurred_at)
  values (organization_row.id, 'Configuration initiale de l’entreprise terminée', request_row.full_name, now());
  return organization_row;
end;
$$;

-- All account request reads remain server-filtered to the owner or a platform admin.
drop policy if exists account_requests_select_own_or_admin on public.account_requests;
create policy account_requests_select_own_or_admin on public.account_requests
  for select to authenticated
  using (auth_user_id = (select auth.uid()) or private.is_platform_admin());

revoke all on function public.find_auth_user_id_by_email(text) from public, anon, authenticated;
revoke all on function public.record_account_invitation(uuid, uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.record_account_invitation_error(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.find_auth_user_id_by_email(text) to service_role;
grant execute on function public.record_account_invitation(uuid, uuid, uuid, boolean) to service_role;
grant execute on function public.record_account_invitation_error(uuid, uuid, text) to service_role;
revoke all on function public.current_user_is_platform_admin() from public, anon;
grant execute on function public.current_user_is_platform_admin() to authenticated;
grant execute on function public.accept_account_invitation() to authenticated;
grant execute on function public.complete_organization_onboarding(jsonb) to authenticated;
