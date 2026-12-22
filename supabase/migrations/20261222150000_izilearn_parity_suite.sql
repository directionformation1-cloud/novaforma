-- NovaForma: IZILearn functional parity suite.
-- Apply after 20261118150000_account_email_verification_backfill.sql.
-- Keeps the no-payment account-request + platform-admin approval flow intact.

-- 1. Enrich existing business tables safely.
alter table public.organizations
  add column if not exists logo_path text,
  add column if not exists website text,
  add column if not exists catalog_public boolean not null default false;

alter table public.organization_settings
  add column if not exists logo_path text not null default '',
  add column if not exists website text not null default '',
  add column if not exists catalog_public boolean not null default false,
  add column if not exists qualiopi_certified boolean not null default false,
  add column if not exists qualiopi_expiry date,
  add column if not exists qualiopi_certifier text not null default '',
  add column if not exists iban text not null default '',
  add column if not exists bic text not null default '',
  add column if not exists payment_terms text not null default 'Paiement à 30 jours par virement bancaire.';

alter table public.companies
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists opco_name text not null default '',
  add column if not exists idcc_code text not null default '',
  add column if not exists naf_code text not null default '',
  add column if not exists city text not null default '',
  add column if not exists postal_code text not null default '';

alter table public.opportunities
  add column if not exists lost_reason text not null default '';

alter table public.sessions
  add column if not exists capacity integer not null default 12 check (capacity > 0),
  add column if not exists convocation_note text not null default '';

alter table public.enrollments
  add column if not exists funder_name text not null default '',
  add column if not exists hours_completed numeric(7,2) not null default 0 check (hours_completed >= 0);

alter table public.invoices
  add column if not exists funder_type text not null default 'Direct',
  add column if not exists funding_case_id uuid references public.funding_cases(id) on delete set null,
  add column if not exists parent_invoice_id uuid references public.invoices(id) on delete set null,
  add column if not exists vat_exempt_reason text not null default '';

-- 2. New tables for team invitations, CRM history, public catalog,
--    funding checklists, document numbering and learner quiz attempts.
create table if not exists public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  role public.member_role not null default 'trainer',
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  invited_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '14 days'),
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (role::text in ('administrator', 'commercial', 'pedagogical_quality', 'trainer', 'learner', 'company', 'funder'))
);

create index if not exists org_invitations_org_idx on public.organization_invitations (organization_id, created_at desc);

create table if not exists public.contact_interactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete cascade,
  company_id uuid references public.companies(id) on delete cascade,
  opportunity_id uuid references public.opportunities(id) on delete cascade,
  channel text not null default 'Note' check (channel in ('Note', 'Appel', 'E-mail', 'Rendez-vous', 'SMS', 'Relance')),
  direction text not null default 'Sortant' check (direction in ('Entrant', 'Sortant', 'Interne')),
  subject text not null,
  summary text not null default '',
  follow_up_date date,
  author_id uuid references auth.users(id) on delete set null,
  author_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contact_interactions_org_idx on public.contact_interactions (organization_id, created_at desc);

create table if not exists public.opportunity_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  previous_stage text,
  new_stage text not null,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists opportunity_events_opp_idx on public.opportunity_events (opportunity_id, created_at desc);

create table if not exists public.catalog_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null default '',
  company_name text not null default '',
  funder_type text not null default 'Direct',
  message text not null default '',
  status text not null default 'Nouveau' check (status in ('Nouveau', 'Contacté', 'Converti', 'Archivé')),
  converted_contact_id uuid references public.contacts(id) on delete set null,
  converted_opportunity_id uuid references public.opportunities(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists catalog_requests_org_idx on public.catalog_requests (organization_id, status, created_at desc);

create table if not exists public.document_sequences (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  doc_type text not null check (doc_type in ('FA', 'DV', 'AV', 'CERT', 'CONV')),
  fiscal_year integer not null,
  last_number integer not null default 0 check (last_number >= 0),
  primary key (organization_id, doc_type, fiscal_year)
);

create table if not exists public.funding_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  funding_case_id uuid not null references public.funding_cases(id) on delete cascade,
  name text not null,
  required boolean not null default true,
  status text not null default 'À fournir' check (status in ('À fournir', 'Déposé', 'Validé', 'Refusé')),
  document_id uuid references public.documents(id) on delete set null,
  version integer not null default 1 check (version > 0),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists funding_documents_case_idx on public.funding_documents (funding_case_id, created_at desc);

create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  attempt_number integer not null default 1 check (attempt_number > 0),
  answers jsonb not null default '{}'::jsonb,
  score_percent numeric(5,2) not null default 0,
  score numeric(6,2) not null default 0,
  passed boolean not null default false,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (assessment_id, enrollment_id, attempt_number)
);

create index if not exists assessment_attempts_enrollment_idx on public.assessment_attempts (enrollment_id, assessment_id);

-- 3. Role helpers (active accounts only).
create or replace function private.has_org_role(target_organization_id uuid, allowed_roles text[])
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
      and role::text = any(allowed_roles)
  );
$$;

grant execute on function private.has_org_role(uuid, text[]) to authenticated;

-- 4. Track pipeline stage transitions automatically.
create or replace function private.log_opportunity_stage_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or old.stage is distinct from new.stage then
    insert into public.opportunity_events (organization_id, opportunity_id, previous_stage, new_stage, actor_id)
    values (new.organization_id, new.id, case when tg_op = 'INSERT' then null else old.stage end, new.stage, (select auth.uid()));
  end if;
  return new;
end;
$$;

drop trigger if exists log_opportunity_stage on public.opportunities;
create trigger log_opportunity_stage
  after insert or update of stage on public.opportunities
  for each row execute function private.log_opportunity_stage_change();

-- 5. Enable RLS & baseline policies on new tables.
do $$ declare t text; begin
  foreach t in array array['organization_invitations', 'contact_interactions', 'opportunity_events', 'catalog_requests', 'funding_documents', 'assessment_attempts'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  foreach t in array array['organization_invitations', 'contact_interactions', 'catalog_requests', 'funding_documents'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

alter table public.document_sequences enable row level security;
revoke all on table public.document_sequences from public, anon, authenticated;

-- Cross-org integrity for new tables.
create or replace function private.check_extended_links()
returns trigger
language plpgsql
set search_path = ''
as $$
declare target_org uuid;
begin
  if tg_table_name = 'funding_documents' then
    select organization_id into target_org from public.funding_cases where id = new.funding_case_id;
    if target_org is distinct from new.organization_id then raise exception 'Dossier de financement hors organisme.'; end if;
    if new.document_id is not null then
      select organization_id into target_org from public.documents where id = new.document_id;
      if target_org is distinct from new.organization_id then raise exception 'Document hors organisme.'; end if;
    end if;
  elsif tg_table_name = 'assessment_attempts' then
    select organization_id into target_org from public.enrollments where id = new.enrollment_id;
    if target_org is distinct from new.organization_id then raise exception 'Inscription hors organisme.'; end if;
  elsif tg_table_name = 'catalog_requests' then
    select organization_id into target_org from public.programs where id = new.program_id;
    if target_org is distinct from new.organization_id then raise exception 'Programme hors organisme.'; end if;
  end if;
  return new;
end;
$$;

drop trigger if exists check_extended_links on public.funding_documents;
create trigger check_extended_links before insert or update on public.funding_documents
  for each row execute function private.check_extended_links();
drop trigger if exists check_extended_links on public.assessment_attempts;
create trigger check_extended_links before insert or update on public.assessment_attempts
  for each row execute function private.check_extended_links();
drop trigger if exists check_extended_links on public.catalog_requests;
create trigger check_extended_links before insert or update on public.catalog_requests
  for each row execute function private.check_extended_links();

-- Organization invitations: org admins manage.
drop policy if exists org_invitations_admin on public.organization_invitations;
create policy org_invitations_admin on public.organization_invitations
  for all to authenticated
  using (private.is_org_admin(organization_id))
  with check (private.is_org_admin(organization_id));

-- Contact interactions: org admins & commercial.
drop policy if exists contact_interactions_staff on public.contact_interactions;
create policy contact_interactions_staff on public.contact_interactions
  for all to authenticated
  using (private.has_org_role(organization_id, array['owner', 'administrator', 'commercial']))
  with check (private.has_org_role(organization_id, array['owner', 'administrator', 'commercial']));

-- Opportunity events: org admins & commercial read.
drop policy if exists opportunity_events_read on public.opportunity_events;
create policy opportunity_events_read on public.opportunity_events
  for select to authenticated
  using (private.has_org_role(organization_id, array['owner', 'administrator', 'commercial']));

-- Catalog requests: org admins & commercial manage.
drop policy if exists catalog_requests_staff on public.catalog_requests;
create policy catalog_requests_staff on public.catalog_requests
  for all to authenticated
  using (private.has_org_role(organization_id, array['owner', 'administrator', 'commercial']))
  with check (private.has_org_role(organization_id, array['owner', 'administrator', 'commercial']));

-- Funding documents: org admins & commercial manage; funder reads.
drop policy if exists funding_documents_staff on public.funding_documents;
create policy funding_documents_staff on public.funding_documents
  for all to authenticated
  using (private.has_org_role(organization_id, array['owner', 'administrator', 'commercial']))
  with check (private.has_org_role(organization_id, array['owner', 'administrator', 'commercial']));

drop policy if exists funding_documents_funder_select on public.funding_documents;
create policy funding_documents_funder_select on public.funding_documents
  for select to authenticated
  using (private.has_org_role(organization_id, array['funder']));

-- Assessment attempts: staff read; learner reads own.
drop policy if exists assessment_attempts_staff_select on public.assessment_attempts;
create policy assessment_attempts_staff_select on public.assessment_attempts
  for select to authenticated
  using (private.has_org_role(organization_id, array['owner', 'administrator', 'pedagogical_quality', 'trainer']));

drop policy if exists assessment_attempts_learner_select on public.assessment_attempts;
create policy assessment_attempts_learner_select on public.assessment_attempts
  for select to authenticated
  using (
    exists (
      select 1 from public.enrollments e
      join public.contacts c on c.id = e.contact_id
      where e.id = assessment_attempts.enrollment_id
        and c.user_id = (select auth.uid())
    )
  );

-- Fine-grained RLS additions for commercial, pedagogical_quality, learner, company, funder.
do $$ declare t text; begin
  foreach t in array array['contacts', 'companies', 'opportunities', 'admission_steps', 'funding_cases', 'communication_drafts', 'invoices', 'payments', 'documents'] loop
    execute format('drop policy if exists commercial_access on public.%I', t);
    execute format('create policy commercial_access on public.%I for all to authenticated using (private.has_org_role(organization_id, array[''commercial''])) with check (private.has_org_role(organization_id, array[''commercial'']))', t);
  end loop;
  foreach t in array array['programs', 'course_modules', 'lessons', 'sessions', 'rooms', 'calendar_events', 'trainers', 'enrollments', 'attendance_records', 'assessments', 'assessment_submissions', 'progress_records', 'training_certificates', 'certifications', 'quality_items', 'quality_actions', 'satisfaction_responses', 'documents'] loop
    execute format('drop policy if exists pedagogical_quality_access on public.%I', t);
    execute format('create policy pedagogical_quality_access on public.%I for all to authenticated using (private.has_org_role(organization_id, array[''pedagogical_quality''])) with check (private.has_org_role(organization_id, array[''pedagogical_quality'']))', t);
  end loop;
end $$;

drop policy if exists contacts_pedagogical_select on public.contacts;
create policy contacts_pedagogical_select on public.contacts
  for select to authenticated
  using (private.has_org_role(organization_id, array['pedagogical_quality', 'trainer']));

-- Learner own-data policies.
drop policy if exists contacts_learner_self on public.contacts;
create policy contacts_learner_self on public.contacts
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists enrollments_learner_self on public.enrollments;
create policy enrollments_learner_self on public.enrollments
  for select to authenticated
  using (exists (select 1 from public.contacts c where c.id = enrollments.contact_id and c.user_id = (select auth.uid())));

drop policy if exists programs_learner_select on public.programs;
create policy programs_learner_select on public.programs
  for select to authenticated
  using (
    published and exists (
      select 1 from public.enrollments e
      join public.contacts c on c.id = e.contact_id
      where e.program_id = programs.id and c.user_id = (select auth.uid())
    )
  );

drop policy if exists modules_learner_select on public.course_modules;
create policy modules_learner_select on public.course_modules
  for select to authenticated
  using (exists (
    select 1 from public.enrollments e
    join public.contacts c on c.id = e.contact_id
    where e.program_id = course_modules.program_id and c.user_id = (select auth.uid())
  ));

drop policy if exists lessons_learner_select on public.lessons;
create policy lessons_learner_select on public.lessons
  for select to authenticated
  using (published and exists (
    select 1 from public.course_modules m
    join public.enrollments e on e.program_id = m.program_id
    join public.contacts c on c.id = e.contact_id
    where m.id = lessons.module_id and c.user_id = (select auth.uid())
  ));

drop policy if exists attendance_learner_select on public.attendance_records;
create policy attendance_learner_select on public.attendance_records
  for select to authenticated
  using (exists (select 1 from public.contacts c where c.id = attendance_records.contact_id and c.user_id = (select auth.uid())));

drop policy if exists certificates_learner_select on public.training_certificates;
create policy certificates_learner_select on public.training_certificates
  for select to authenticated
  using (exists (
    select 1 from public.enrollments e
    join public.contacts c on c.id = e.contact_id
    where e.id = training_certificates.enrollment_id and c.user_id = (select auth.uid())
  ));

drop policy if exists progress_learner_self on public.progress_records;
create policy progress_learner_self on public.progress_records
  for select to authenticated
  using (exists (
    select 1 from public.enrollments e
    join public.contacts c on c.id = e.contact_id
    where e.id = progress_records.enrollment_id and c.user_id = (select auth.uid())
  ));

drop policy if exists satisfaction_learner_insert on public.satisfaction_responses;
create policy satisfaction_learner_insert on public.satisfaction_responses
  for insert to authenticated
  with check (exists (select 1 from public.contacts c where c.id = satisfaction_responses.contact_id and c.user_id = (select auth.uid())));

-- Company portal read-only policies (matched by company.user_id).
drop policy if exists companies_self_select on public.companies;
create policy companies_self_select on public.companies
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists contacts_company_select on public.contacts;
create policy contacts_company_select on public.contacts
  for select to authenticated
  using (exists (
    select 1 from public.companies co
    where co.user_id = (select auth.uid())
      and co.organization_id = contacts.organization_id
      and (lower(coalesce(contacts.company, '')) = lower(co.name))
  ));

drop policy if exists enrollments_company_select on public.enrollments;
create policy enrollments_company_select on public.enrollments
  for select to authenticated
  using (exists (
    select 1 from public.contacts c
    join public.companies co on co.organization_id = c.organization_id and lower(coalesce(c.company, '')) = lower(co.name)
    where c.id = enrollments.contact_id and co.user_id = (select auth.uid())
  ));

drop policy if exists funding_cases_funder_select on public.funding_cases;
create policy funding_cases_funder_select on public.funding_cases
  for select to authenticated
  using (private.has_org_role(organization_id, array['funder']));

-- 6. Public catalog RPC (exposes only explicitly published programs of public catalogs).
create or replace function public.list_public_catalog_programs()
returns table (
  id uuid,
  organization_id uuid,
  organization_name text,
  title text,
  category text,
  duration numeric,
  format text,
  price numeric,
  price_label text,
  description text,
  objectives text,
  prerequisites text,
  target_audience text,
  certification_code text,
  access_delay text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.organization_id,
    coalesce(nullif(o.name, ''), 'Organisme partenaire') as organization_name,
    p.title,
    coalesce(p.category, ''),
    p.duration::numeric,
    coalesce(p.format, 'Présentiel'),
    coalesce(p.price, 0),
    coalesce(p.price_label, ''),
    coalesce(p.description, ''),
    coalesce(p.objectives, ''),
    coalesce(p.prerequisites, ''),
    coalesce(p.target_audience, ''),
    coalesce(p.certification_code, ''),
    coalesce(p.access_delay, '')
  from public.programs p
  join public.organizations o on o.id = p.organization_id
  where p.published = true
    and o.onboarding_status = 'active'
    and o.catalog_public = true
  order by p.created_at desc
  limit 100;
$$;

grant execute on function public.list_public_catalog_programs() to anon, authenticated;

create or replace function public.submit_catalog_request(
  p_program_id uuid,
  p_full_name text,
  p_email text,
  p_phone text default '',
  p_company_name text default '',
  p_funder_type text default 'Direct',
  p_message text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_org uuid;
  new_id uuid;
begin
  if nullif(btrim(p_full_name), '') is null or nullif(btrim(p_email), '') is null then
    raise exception 'Le nom complet et l’adresse e-mail sont obligatoires.';
  end if;
  select p.organization_id into target_org
  from public.programs p
  join public.organizations o on o.id = p.organization_id
  where p.id = p_program_id and p.published = true and o.catalog_public = true;
  if target_org is null then
    raise exception 'Cette formation n’est pas ouverte aux demandes publiques.';
  end if;
  insert into public.catalog_requests (
    organization_id, program_id, full_name, email, phone, company_name, funder_type, message
  ) values (
    target_org, p_program_id, btrim(p_full_name), lower(btrim(p_email)),
    coalesce(btrim(p_phone), ''), coalesce(btrim(p_company_name), ''),
    coalesce(nullif(btrim(p_funder_type), ''), 'Direct'), coalesce(btrim(p_message), '')
  ) returning id into new_id;
  return new_id;
end;
$$;

grant execute on function public.submit_catalog_request(uuid, text, text, text, text, text, text) to anon, authenticated;

-- 7. Sequential document numbering RPC (atomic).
create or replace function public.next_document_number(p_organization_id uuid, p_doc_type text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_yr integer := extract(year from current_date)::integer;
  next_num integer;
  prefix text;
begin
  if not private.has_org_role(p_organization_id, array['owner', 'administrator', 'commercial']) then
    raise exception 'Accès refusé.';
  end if;
  if p_doc_type not in ('FA', 'DV', 'AV', 'CERT', 'CONV') then
    raise exception 'Type de document invalide.';
  end if;
  insert into public.document_sequences (organization_id, doc_type, fiscal_year, last_number)
  values (p_organization_id, p_doc_type, current_yr, 1)
  on conflict (organization_id, doc_type, fiscal_year)
  do update set last_number = public.document_sequences.last_number + 1
  returning last_number into next_num;

  select case
    when p_doc_type = 'FA' then coalesce(nullif(invoice_prefix, ''), 'FA')
    when p_doc_type = 'DV' then coalesce(nullif(quote_prefix, ''), 'DV')
    else p_doc_type
  end into prefix
  from public.organization_settings
  where organization_id = p_organization_id;

  return coalesce(prefix, p_doc_type) || '-' || current_yr::text || '-' || lpad(next_num::text, 4, '0');
end;
$$;

revoke all on function public.next_document_number(uuid, text) from public, anon;
grant execute on function public.next_document_number(uuid, text) to authenticated;

-- 8. Team invitations & management RPCs.
create or replace function public.invite_organization_member(
  p_organization_id uuid,
  p_email text,
  p_role text
)
returns public.organization_invitations
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv public.organization_invitations;
begin
  if not private.is_org_admin(p_organization_id) then
    raise exception 'Seul un administrateur d’organisation peut inviter un membre.';
  end if;
  if nullif(btrim(p_email), '') is null then
    raise exception 'Adresse e-mail obligatoire.';
  end if;
  if p_role not in ('administrator', 'commercial', 'pedagogical_quality', 'trainer', 'learner', 'company', 'funder') then
    raise exception 'Rôle non autorisé pour une invitation.';
  end if;
  insert into public.organization_invitations (organization_id, email, role, invited_by)
  values (p_organization_id, lower(btrim(p_email)), p_role::public.member_role, (select auth.uid()))
  returning * into inv;
  return inv;
end;
$$;

revoke all on function public.invite_organization_member(uuid, text, text) from public, anon;
grant execute on function public.invite_organization_member(uuid, text, text) to authenticated;

create or replace function public.accept_organization_invitation(p_token text)
returns public.organization_members
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  caller_email text;
  inv public.organization_invitations;
  member_row public.organization_members;
begin
  if caller is null then raise exception 'Connectez-vous pour accepter cette invitation.'; end if;
  select email into caller_email from auth.users where id = caller;
  select * into inv from public.organization_invitations
  where token = p_token and accepted_at is null and revoked_at is null for update;
  if not found then raise exception 'Invitation introuvable ou déjà utilisée.'; end if;
  if inv.expires_at < now() then raise exception 'Cette invitation a expiré.'; end if;
  if lower(coalesce(caller_email, '')) <> lower(inv.email) then
    raise exception 'Cette invitation est destinée à une autre adresse e-mail.';
  end if;
  insert into public.organization_members (organization_id, user_id, role)
  values (inv.organization_id, caller, inv.role)
  on conflict (organization_id, user_id) do update set role = excluded.role
  returning * into member_row;

  update public.organization_invitations
  set accepted_at = now(), accepted_by = caller, updated_at = now()
  where id = inv.id;

  update public.account_requests
  set status = 'active', organization_id = inv.organization_id, onboarding_completed_at = coalesce(onboarding_completed_at, now()), updated_at = now()
  where id = caller;

  -- Link existing contact/trainer/company record matching the email.
  update public.contacts set user_id = caller
  where organization_id = inv.organization_id and lower(coalesce(email, '')) = lower(inv.email) and user_id is null;
  update public.trainers set user_id = caller
  where organization_id = inv.organization_id and lower(coalesce(email, '')) = lower(inv.email) and user_id is null;
  update public.companies set user_id = caller
  where organization_id = inv.organization_id and lower(coalesce(email, '')) = lower(inv.email) and user_id is null;

  return member_row;
end;
$$;

revoke all on function public.accept_organization_invitation(text) from public, anon;
grant execute on function public.accept_organization_invitation(text) to authenticated;

create or replace function public.list_organization_team(p_organization_id uuid)
returns table (
  user_id uuid,
  email text,
  full_name text,
  role text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_org_admin(p_organization_id) then
    raise exception 'Accès refusé.';
  end if;
  return query
  select m.user_id, coalesce(p.email, ''), coalesce(p.full_name, ''), m.role::text, m.created_at
  from public.organization_members m
  left join public.profiles p on p.id = m.user_id
  where m.organization_id = p_organization_id
  order by m.created_at asc;
end;
$$;

revoke all on function public.list_organization_team(uuid) from public, anon;
grant execute on function public.list_organization_team(uuid) to authenticated;

-- 9. Learner LMS safe assessment fetch & server-side auto-grading.
create or replace function public.list_learner_assessments(p_program_id uuid)
returns table (
  id uuid,
  program_id uuid,
  module_id uuid,
  title text,
  phase text,
  assessment_type text,
  instructions text,
  passing_score numeric,
  max_score numeric,
  max_attempts integer,
  time_limit integer,
  questions jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.enrollments e
    join public.contacts c on c.id = e.contact_id
    where e.program_id = p_program_id and c.user_id = (select auth.uid())
  ) then
    raise exception 'Accès non autorisé à ce programme.';
  end if;
  return query
  select
    a.id, a.program_id, a.module_id, a.title, a.phase, a.assessment_type,
    a.instructions, a.passing_score, a.max_score, a.max_attempts, a.time_limit,
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q->>'id',
        'prompt', q->>'prompt',
        'choices', q->'choices'
      ))
      from jsonb_array_elements(coalesce(a.questions, '[]'::jsonb)) q
    ), '[]'::jsonb) as questions
  from public.assessments a
  where a.program_id = p_program_id and a.published = true;
end;
$$;

revoke all on function public.list_learner_assessments(uuid) from public, anon;
grant execute on function public.list_learner_assessments(uuid) to authenticated;

create or replace function public.submit_assessment_attempt(
  p_assessment_id uuid,
  p_enrollment_id uuid,
  p_answers jsonb
)
returns public.assessment_attempts
language plpgsql
security definer
set search_path = ''
as $$
declare
  assess public.assessments;
  enr public.enrollments;
  total_q integer;
  correct_q integer := 0;
  attempt_num integer;
  pct numeric(5,2);
  raw_score numeric(6,2);
  attempt_row public.assessment_attempts;
  idx integer := 0;
  q jsonb;
begin
  select * into enr from public.enrollments where id = p_enrollment_id;
  if enr.id is null then raise exception 'Inscription introuvable.'; end if;
  if not exists (select 1 from public.contacts c where c.id = enr.contact_id and c.user_id = (select auth.uid())) then
    raise exception 'Vous ne pouvez soumettre que vos propres évaluations.';
  end if;
  select * into assess from public.assessments where id = p_assessment_id and published = true;
  if assess.id is null or assess.program_id <> enr.program_id then
    raise exception 'Évaluation indisponible pour cette inscription.';
  end if;
  select coalesce(max(attempt_number), 0) + 1 into attempt_num
  from public.assessment_attempts where assessment_id = assess.id and enrollment_id = enr.id;
  if attempt_num > assess.max_attempts then
    raise exception 'Nombre maximal de tentatives atteint.';
  end if;

  total_q := jsonb_array_length(coalesce(assess.questions, '[]'::jsonb));
  if total_q = 0 then raise exception 'Cette évaluation ne contient aucune question.'; end if;

  for q in select value from jsonb_array_elements(assess.questions) loop
    if (p_answers ->> idx::text) is not null and (p_answers ->> idx::text)::integer = (q ->> 'correct')::integer then
      correct_q := correct_q + 1;
    end if;
    idx := idx + 1;
  end loop;

  pct := round((correct_q::numeric / total_q::numeric) * 100, 2);
  raw_score := round((pct / 100) * assess.max_score, 2);

  insert into public.assessment_attempts (
    organization_id, assessment_id, enrollment_id, attempt_number,
    answers, score_percent, score, passed
  ) values (
    enr.organization_id, assess.id, enr.id, attempt_num,
    coalesce(p_answers, '{}'::jsonb), pct, raw_score, (pct >= assess.passing_score)
  ) returning * into attempt_row;

  insert into public.assessment_submissions (
    organization_id, assessment_id, enrollment_id, answer, score, status, submitted_at
  ) values (
    enr.organization_id, assess.id, enr.id, coalesce(p_answers, '{}'::jsonb), raw_score, 'Corrigé', now()
  )
  on conflict (assessment_id, enrollment_id) do update set
    answer = excluded.answer,
    score = greatest(coalesce(public.assessment_submissions.score, 0), excluded.score),
    status = 'Corrigé',
    submitted_at = now(),
    updated_at = now();

  return attempt_row;
end;
$$;

revoke all on function public.submit_assessment_attempt(uuid, uuid, jsonb) from public, anon;
grant execute on function public.submit_assessment_attempt(uuid, uuid, jsonb) to authenticated;

-- 10. Learner lesson completion & automatic enrollment progress recalculation.
create or replace function public.record_lesson_progress(
  p_enrollment_id uuid,
  p_lesson_id uuid,
  p_percent integer default 100
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  enr public.enrollments;
  total_lessons integer;
  done_lessons integer;
  new_progress integer;
begin
  select * into enr from public.enrollments where id = p_enrollment_id;
  if enr.id is null then raise exception 'Inscription introuvable.'; end if;
  if not exists (select 1 from public.contacts c where c.id = enr.contact_id and c.user_id = (select auth.uid()))
     and not private.has_org_role(enr.organization_id, array['owner', 'administrator', 'pedagogical_quality', 'trainer']) then
    raise exception 'Accès refusé.';
  end if;

  insert into public.progress_records (
    organization_id, enrollment_id, lesson_id, status, progress_percent, last_accessed_at, completed_at
  ) values (
    enr.organization_id, enr.id, p_lesson_id,
    case when p_percent >= 100 then 'Terminé' else 'En cours' end,
    greatest(0, least(100, p_percent)),
    now(),
    case when p_percent >= 100 then now() else null end
  )
  on conflict (enrollment_id, lesson_id) do update set
    status = case when excluded.progress_percent >= 100 then 'Terminé' else 'En cours' end,
    progress_percent = greatest(public.progress_records.progress_percent, excluded.progress_percent),
    last_accessed_at = now(),
    completed_at = case when excluded.progress_percent >= 100 then coalesce(public.progress_records.completed_at, now()) else public.progress_records.completed_at end,
    updated_at = now();

  select count(*) into total_lessons
  from public.lessons l
  join public.course_modules m on m.id = l.module_id
  where m.program_id = enr.program_id and l.published = true;

  select count(*) into done_lessons
  from public.progress_records pr
  join public.lessons l on l.id = pr.lesson_id
  join public.course_modules m on m.id = l.module_id
  where pr.enrollment_id = enr.id and m.program_id = enr.program_id and l.published = true and pr.progress_percent >= 100;

  new_progress := case when total_lessons > 0 then round((done_lessons::numeric / total_lessons::numeric) * 100)::integer else 0 end;
  update public.enrollments
  set progress = new_progress,
      status = case when new_progress >= 100 then 'Terminé' else status end,
      completed_at = case when new_progress >= 100 then coalesce(completed_at, now()) else completed_at end,
      updated_at = now()
  where id = enr.id;

  return new_progress;
end;
$$;

revoke all on function public.record_lesson_progress(uuid, uuid, integer) from public, anon;
grant execute on function public.record_lesson_progress(uuid, uuid, integer) to authenticated;

-- 11. Smooth account-approval -> onboarding -> full workspace access.
-- Allows a platform administrator to approve a request even when email confirmation
-- has not yet completed in Supabase Auth (while preserving the audit trail).
-- Also ensures an already-linked organization activates immediately.
create or replace function public.approve_account_request(p_request_id uuid)
returns public.account_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.account_requests;
  confirmed_at timestamptz;
  existing_org uuid;
  previous_status text;
  next_status text;
  reason_note text;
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

  select email_confirmed_at into confirmed_at
  from auth.users
  where id = p_request_id;

  select organization_id into existing_org
  from public.organization_members
  where user_id = p_request_id
  limit 1;

  next_status := case when existing_org is not null then 'active' else 'approved' end;
  reason_note := case when confirmed_at is null then 'Approbation manuelle par administrateur (e-mail non confirmé).' else null end;

  update public.account_requests
  set status = next_status,
      organization_id = coalesce(existing_org, organization_id),
      onboarding_completed_at = case when existing_org is not null then coalesce(onboarding_completed_at, now()) else onboarding_completed_at end,
      email_verified_at = coalesce(email_verified_at, confirmed_at),
      reviewed_by = (select auth.uid()),
      reviewed_at = now(),
      rejection_reason = null,
      suspension_reason = null,
      updated_at = now()
  where id = p_request_id
  returning * into request_row;

  insert into public.platform_audit_events
    (request_id, actor_id, action, reason, previous_status, new_status)
  values (p_request_id, (select auth.uid()), 'approved', reason_note, previous_status, next_status);

  return request_row;
end;
$$;

grant execute on function public.approve_account_request(uuid) to authenticated;

-- Also save optional website and catalog_public during organization onboarding
-- so the newly approved owner immediately has every feature configured.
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
  requested_catalog_public boolean;
begin
  if requester is null then raise exception 'Authentification requise.'; end if;
  select * into request_row from public.account_requests where id = requester for update;
  if not found or request_row.status <> 'approved' then
    raise exception 'Votre demande doit être approuvée avant la configuration.';
  end if;
  if exists (select 1 from public.organization_members where user_id = requester) then
    raise exception 'Une adhésion à une organisation existe déjà pour ce compte.';
  end if;

  requested_name := coalesce(nullif(trim(p_organization ->> 'legal_name'), ''), nullif(trim(request_row.organization_name), ''));
  requested_activity := nullif(trim(p_organization ->> 'activity_type'), '');
  requested_siret := nullif(regexp_replace(coalesce(p_organization ->> 'siret', ''), '\s', '', 'g'), '');
  requested_catalog_public := coalesce((p_organization ->> 'catalog_public')::boolean, false);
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
    invoice_prefix, quote_prefix, website, catalog_public,
    created_by, onboarding_status, configured_at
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
    nullif(trim(p_organization ->> 'website'), ''),
    requested_catalog_public,
    requester, 'active', now()
  ) returning * into organization_row;

  insert into public.organization_members (organization_id, user_id, role)
  values (organization_row.id, requester, 'owner');

  insert into public.organization_settings (
    organization_id, legal_name, siret, nda, uai, address, email, phone,
    quality_contact, disability_contact, invoice_prefix, quote_prefix,
    activity_type, legal_form, naf_code, director_name, director_title,
    pedagogical_contact, billing_email, vat_status, vat_rate,
    website, catalog_public
  ) values (
    organization_row.id, requested_name, coalesce(requested_siret, ''),
    coalesce(organization_row.nda, ''), coalesce(organization_row.uai, ''),
    coalesce(organization_row.address, ''), coalesce(organization_row.email, ''),
    coalesce(organization_row.phone, ''), coalesce(organization_row.quality_contact, ''),
    coalesce(organization_row.disability_contact, ''), organization_row.invoice_prefix,
    organization_row.quote_prefix, requested_activity, coalesce(organization_row.legal_form, ''),
    coalesce(organization_row.naf_code, ''), coalesce(organization_row.director_name, ''),
    coalesce(organization_row.director_title, ''), coalesce(organization_row.pedagogical_contact, ''),
    coalesce(organization_row.billing_email, ''), organization_row.vat_status, organization_row.vat_rate,
    coalesce(organization_row.website, ''), requested_catalog_public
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

grant execute on function public.complete_organization_onboarding(jsonb) to authenticated;
