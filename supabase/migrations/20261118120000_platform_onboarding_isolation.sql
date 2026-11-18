-- Novaforma platform administration, organization onboarding and access revocation.
-- Approval deliberately does not create an organization: the approved requester
-- completes the organization identity in a separate atomic RPC.

alter type public.member_role add value if not exists 'pedagogical_quality';

alter table public.account_requests
  drop constraint if exists account_requests_status_check;
alter table public.account_requests
  add constraint account_requests_status_check
  check (status in ('pending', 'approved', 'active', 'suspended', 'rejected'));

alter table public.account_requests
  add column if not exists email_verified_at timestamptz,
  add column if not exists organization_id uuid references public.organizations(id) on delete set null,
  add column if not exists onboarding_completed_at timestamptz,
  add column if not exists suspended_by uuid references auth.users(id),
  add column if not exists suspended_at timestamptz,
  add column if not exists suspension_reason text;

alter table public.organizations
  add column if not exists onboarding_status text not null default 'active'
    check (onboarding_status in ('configuration_required', 'active')),
  add column if not exists activity_type text,
  add column if not exists legal_name text,
  add column if not exists siret text,
  add column if not exists nda text,
  add column if not exists uai text,
  add column if not exists legal_form text,
  add column if not exists naf_code text,
  add column if not exists director_name text,
  add column if not exists director_title text,
  add column if not exists pedagogical_contact text,
  add column if not exists quality_contact text,
  add column if not exists disability_contact text,
  add column if not exists billing_email text,
  add column if not exists vat_status text,
  add column if not exists vat_rate numeric(5,2) check (vat_rate between 0 and 100),
  add column if not exists invoice_prefix text,
  add column if not exists quote_prefix text,
  add column if not exists configured_at timestamptz;

alter table public.organization_settings
  add column if not exists activity_type text not null default '',
  add column if not exists legal_form text not null default '',
  add column if not exists naf_code text not null default '',
  add column if not exists director_name text not null default '',
  add column if not exists director_title text not null default '',
  add column if not exists pedagogical_contact text not null default '',
  add column if not exists billing_email text not null default '',
  add column if not exists vat_status text,
  add column if not exists vat_rate numeric(5,2) check (vat_rate between 0 and 100);

create table if not exists public.platform_audit_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.account_requests(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('approved', 'rejected', 'suspended', 'reactivated')),
  reason text,
  previous_status text,
  new_status text not null,
  created_at timestamptz not null default now()
);

create index if not exists platform_audit_request_created_idx
  on public.platform_audit_events (request_id, created_at desc);

alter table public.platform_audit_events enable row level security;
drop policy if exists platform_audit_admin_select on public.platform_audit_events;
create policy platform_audit_admin_select on public.platform_audit_events
  for select to authenticated using (private.is_platform_admin());
grant select on public.platform_audit_events to authenticated;

-- An account must be active before any organization RLS helper can authorize it.
create or replace function private.account_is_active(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select status = 'active'
    from public.account_requests
    where id = target_user_id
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
      and r.status not in ('suspended', 'rejected')
    from public.profiles p
    join public.account_requests r on r.id = p.id
    where p.id = (select auth.uid())
  ), false);
$$;

create or replace function private.is_org_member(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.account_is_active((select auth.uid())) and exists (
    select 1 from public.organization_members
    where organization_id = target_organization_id
      and user_id = (select auth.uid())
  );
$$;

create or replace function private.is_org_admin(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.account_is_active((select auth.uid())) and exists (
    select 1 from public.organization_members
    where organization_id = target_organization_id
      and user_id = (select auth.uid())
      and role::text in ('owner', 'administrator')
  );
$$;

create or replace function private.is_org_staff(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.account_is_active((select auth.uid())) and exists (
    select 1 from public.organization_members
    where organization_id = target_organization_id
      and user_id = (select auth.uid())
      and role::text in ('owner', 'administrator', 'commercial', 'pedagogical_quality', 'trainer')
  );
$$;

grant execute on function private.account_is_active(uuid) to authenticated;

-- A newly created auth account only receives a profile and an access request.
-- No client organization or client membership is created here, including for
-- the first bootstrap platform administrator.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_organization_name text;
  requested_full_name text;
begin
  requested_organization_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'organization_name'), ''), 'Organisation à configurer');
  requested_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1));

  insert into public.profiles (id, email, full_name, phone, is_platform_admin)
  values (new.id, coalesce(new.email, ''), requested_full_name,
          nullif(trim(new.raw_user_meta_data ->> 'phone'), ''), false)
  on conflict (id) do update set
    email = excluded.email,
    full_name = excluded.full_name,
    phone = excluded.phone,
    updated_at = now();

  insert into public.account_requests (
    id, email, full_name, organization_name, phone, status,
    email_verified_at, reviewed_by, reviewed_at
  ) values (
    new.id, coalesce(new.email, ''), requested_full_name,
    requested_organization_name, nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    'pending',
    new.email_confirmed_at,
    null,
    null
  ) on conflict (id) do nothing;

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
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_verified on auth.users;
create trigger on_auth_user_email_verified
  after update of email_confirmed_at on auth.users
  for each row execute procedure public.sync_account_email_verification();

create or replace function public.approve_account_request(p_request_id uuid)
returns public.account_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.account_requests;
begin
  if not private.is_platform_admin() then
    raise exception 'Seul un administrateur de plateforme peut approuver un compte.';
  end if;

  select * into request_row from public.account_requests
  where id = p_request_id for update;
  if not found then raise exception 'Demande de compte introuvable.'; end if;
  if request_row.status <> 'pending' then raise exception 'Cette demande a déjà été traitée.'; end if;
  if request_row.email_verified_at is null then raise exception 'L’adresse e-mail doit être vérifiée avant approbation.'; end if;

  update public.account_requests
  set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now(),
      rejection_reason = null, suspension_reason = null, updated_at = now()
  where id = p_request_id returning * into request_row;

  insert into public.platform_audit_events
    (request_id, actor_id, action, previous_status, new_status)
  values (p_request_id, (select auth.uid()), 'approved', 'pending', 'approved');
  return request_row;
end;
$$;

create or replace function public.reject_account_request(p_request_id uuid, p_reason text default null)
returns public.account_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.account_requests;
  previous text;
begin
  if not private.is_platform_admin() then
    raise exception 'Seul un administrateur de plateforme peut refuser un compte.';
  end if;
  select status into previous from public.account_requests where id = p_request_id for update;
  if previous is null or previous not in ('pending', 'approved') then
    raise exception 'Demande introuvable ou déjà traitée.';
  end if;
  update public.account_requests
  set status = 'rejected', reviewed_by = (select auth.uid()), reviewed_at = now(),
      rejection_reason = nullif(trim(p_reason), ''), updated_at = now()
  where id = p_request_id returning * into request_row;
  insert into public.platform_audit_events
    (request_id, actor_id, action, reason, previous_status, new_status)
  values (p_request_id, (select auth.uid()), 'rejected', nullif(trim(p_reason), ''), previous, 'rejected');
  return request_row;
end;
$$;

create or replace function public.set_account_suspension(
  p_request_id uuid,
  p_suspended boolean,
  p_reason text default null
)
returns public.account_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.account_requests;
  previous text;
  next_status text;
begin
  if not private.is_platform_admin() then
    raise exception 'Seul un administrateur de plateforme peut suspendre ou réactiver un compte.';
  end if;
  if p_request_id = (select auth.uid()) then
    raise exception 'Vous ne pouvez pas suspendre votre propre compte administrateur.';
  end if;
  select * into request_row from public.account_requests where id = p_request_id for update;
  if not found then raise exception 'Compte introuvable.'; end if;

  if p_suspended then
    if request_row.status <> 'active' then raise exception 'Seul un compte actif peut être suspendu.'; end if;
    next_status := 'suspended';
  else
    if request_row.status <> 'suspended' then raise exception 'Ce compte n’est pas suspendu.'; end if;
    next_status := case when request_row.organization_id is null then 'approved' else 'active' end;
  end if;
  previous := request_row.status;

  update public.account_requests set
    status = next_status,
    suspended_by = case when p_suspended then (select auth.uid()) else null end,
    suspended_at = case when p_suspended then now() else null end,
    suspension_reason = case when p_suspended then nullif(trim(p_reason), '') else null end,
    updated_at = now()
  where id = p_request_id returning * into request_row;

  insert into public.platform_audit_events
    (request_id, actor_id, action, reason, previous_status, new_status)
  values (p_request_id, (select auth.uid()), case when p_suspended then 'suspended' else 'reactivated' end,
          nullif(trim(p_reason), ''), previous, next_status);
  return request_row;
end;
$$;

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
begin
  if requester is null then raise exception 'Authentification requise.'; end if;
  select * into request_row from public.account_requests where id = requester for update;
  if not found or request_row.status <> 'approved' then
    raise exception 'Votre demande doit être approuvée avant la configuration.';
  end if;
  if exists (select 1 from public.organization_members where user_id = requester) then
    raise exception 'Une adhésion à une organisation existe déjà pour ce compte.';
  end if;

  requested_name := nullif(trim(p_organization ->> 'legal_name'), '');
  requested_activity := nullif(trim(p_organization ->> 'activity_type'), '');
  requested_siret := nullif(regexp_replace(coalesce(p_organization ->> 'siret', ''), '\s', '', 'g'), '');
  if requested_name is null then raise exception 'La raison sociale est obligatoire.'; end if;
  if requested_activity not in ('organisme_formation', 'cfa', 'organisme_formation_cfa') then
    raise exception 'Sélectionnez une activité prise en charge.';
  end if;
  if requested_siret is not null and requested_siret !~ '^[0-9]{14}$' then
    raise exception 'Le SIRET doit contenir 14 chiffres.';
  end if;

  insert into public.organizations (
    name, legal_name, activity_type, siret, nda, uai, address, email, phone,
    legal_form, naf_code, director_name, director_title, pedagogical_contact,
    quality_contact, disability_contact, billing_email, vat_status, vat_rate,
    invoice_prefix, quote_prefix, created_by, onboarding_status, configured_at
  ) values (
    coalesce(nullif(trim(p_organization ->> 'display_name'), ''), requested_name),
    requested_name, requested_activity, requested_siret,
    nullif(trim(p_organization ->> 'nda'), ''), nullif(trim(p_organization ->> 'uai'), ''),
    nullif(trim(p_organization ->> 'address'), ''), nullif(trim(p_organization ->> 'email'), ''),
    nullif(trim(p_organization ->> 'phone'), ''), nullif(trim(p_organization ->> 'legal_form'), ''),
    nullif(trim(p_organization ->> 'naf_code'), ''), nullif(trim(p_organization ->> 'director_name'), ''),
    nullif(trim(p_organization ->> 'director_title'), ''), nullif(trim(p_organization ->> 'pedagogical_contact'), ''),
    nullif(trim(p_organization ->> 'quality_contact'), ''), nullif(trim(p_organization ->> 'disability_contact'), ''),
    nullif(trim(p_organization ->> 'billing_email'), ''), nullif(trim(p_organization ->> 'vat_status'), ''),
    nullif(p_organization ->> 'vat_rate', '')::numeric,
    coalesce(nullif(upper(trim(p_organization ->> 'invoice_prefix')), ''), 'FA'),
    coalesce(nullif(upper(trim(p_organization ->> 'quote_prefix')), ''), 'DV'),
    requester, 'active', now()
  ) returning * into organization_row;

  insert into public.organization_members (organization_id, user_id, role)
  values (organization_row.id, requester, 'owner');

  insert into public.organization_settings (
    organization_id, legal_name, siret, nda, uai, address, email, phone,
    quality_contact, disability_contact, invoice_prefix, quote_prefix,
    activity_type, legal_form, naf_code, director_name, director_title,
    pedagogical_contact, billing_email, vat_status, vat_rate
  ) values (
    organization_row.id, requested_name, coalesce(requested_siret, ''),
    coalesce(organization_row.nda, ''), coalesce(organization_row.uai, ''),
    coalesce(organization_row.address, ''), coalesce(organization_row.email, ''),
    coalesce(organization_row.phone, ''), coalesce(organization_row.quality_contact, ''),
    coalesce(organization_row.disability_contact, ''), organization_row.invoice_prefix,
    organization_row.quote_prefix, requested_activity, coalesce(organization_row.legal_form, ''),
    coalesce(organization_row.naf_code, ''), coalesce(organization_row.director_name, ''),
    coalesce(organization_row.director_title, ''), coalesce(organization_row.pedagogical_contact, ''),
    coalesce(organization_row.billing_email, ''), organization_row.vat_status, organization_row.vat_rate
  );

  update public.account_requests set
    status = 'active', organization_id = organization_row.id,
    onboarding_completed_at = now(), updated_at = now()
  where id = requester;

  insert into public.audit_entries (organization_id, action, actor, occurred_at)
  values (organization_row.id, 'Configuration initiale de l’organisation terminée', request_row.full_name, now());
  return organization_row;
end;
$$;

-- Block role escalation and accidental removal of the last owner even when a
-- caller reaches the table directly instead of using the future team UI.
create or replace function private.protect_membership_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and old.user_id = (select auth.uid()) and new.role is distinct from old.role then
    raise exception 'Vous ne pouvez pas modifier votre propre rôle.';
  end if;
  if tg_op = 'DELETE' and old.user_id = (select auth.uid()) then
    raise exception 'Vous ne pouvez pas supprimer votre propre adhésion.';
  end if;
  if tg_op in ('UPDATE', 'DELETE') and old.role::text = 'owner'
     and (tg_op = 'DELETE' or new.role::text <> 'owner')
     and not exists (
       select 1 from public.organization_members m
       where m.organization_id = old.organization_id
         and m.role::text = 'owner' and m.user_id <> old.user_id
     ) then
    raise exception 'Une organisation doit conserver au moins un propriétaire.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

drop trigger if exists protect_membership_changes on public.organization_members;
create trigger protect_membership_changes
  before update or delete on public.organization_members
  for each row execute function private.protect_membership_changes();

-- Existing approved installations already provisioned by older migrations are
-- activated in place. No rows are deleted and no platform admin is enrolled in
-- a new client organization by this migration.
update public.account_requests r
set status = 'active', organization_id = m.organization_id,
    onboarding_completed_at = coalesce(r.onboarding_completed_at, now()), updated_at = now()
from public.organization_members m
where m.user_id = r.id and r.status = 'approved';

update public.account_requests
set status = 'active', updated_at = now()
where id in (select id from public.profiles where is_platform_admin)
  and status = 'approved';

grant execute on function public.complete_organization_onboarding(jsonb) to authenticated;
grant execute on function public.set_account_suspension(uuid, boolean, text) to authenticated;

