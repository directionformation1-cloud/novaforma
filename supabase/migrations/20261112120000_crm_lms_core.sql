-- FormaPilot CRM + LMS core.
-- Apply after 20261112090000_admin_only_compliance.sql.

alter type public.member_role add value if not exists 'super_admin';
alter type public.member_role add value if not exists 'admin';

create or replace function private.is_org_admin(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members
    where organization_id = target_organization_id
      and user_id = (select auth.uid())
      and role::text in ('super_admin', 'owner', 'administrator', 'admin')
  );
$$;

create or replace function private.is_org_staff(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members
    where organization_id = target_organization_id
      and user_id = (select auth.uid())
      and role::text in ('super_admin', 'owner', 'administrator', 'admin', 'trainer')
  );
$$;

alter table public.contacts
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists birth_date date,
  add column if not exists address text,
  add column if not exists postal_code text,
  add column if not exists city text,
  add column if not exists enrollment_status text not null default 'Prospect',
  add column if not exists source text,
  add column if not exists notes text not null default '',
  add column if not exists archived_at timestamptz;

alter table public.companies
  add column if not exists phone text,
  add column if not exists address text,
  add column if not exists siret text,
  add column if not exists tutor_name text,
  add column if not exists tutor_email text,
  add column if not exists notes text not null default '',
  add column if not exists archived_at timestamptz;

alter table public.programs
  add column if not exists description text not null default '',
  add column if not exists objectives text not null default '',
  add column if not exists prerequisites text not null default '',
  add column if not exists completion_criteria text not null default '',
  add column if not exists price numeric(12,2) not null default 0;

alter table public.alerts
  add column if not exists center_id uuid references public.client_centers(id) on delete cascade,
  add column if not exists due_date date;

create table if not exists public.trainers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text,
  phone text,
  specialties text[] not null default '{}',
  status text not null default 'Actif',
  bio text not null default '',
  hourly_rate numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, email)
);

alter table public.sessions
  add column if not exists program_id uuid references public.programs(id) on delete set null,
  add column if not exists trainer_id uuid references public.trainers(id) on delete set null,
  add column if not exists mode text not null default 'Présentiel',
  add column if not exists start_time time,
  add column if not exists end_time time,
  add column if not exists total_hours numeric(7,2) not null default 0,
  add column if not exists meeting_url text,
  add column if not exists notes text not null default '';

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  title text not null,
  description text not null default '',
  position integer not null default 1 check (position > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  module_id uuid not null references public.course_modules(id) on delete cascade,
  title text not null,
  content text not null default '',
  resource_url text,
  resource_type text not null default 'Texte',
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  position integer not null default 1 check (position > 0),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  session_id uuid references public.sessions(id) on delete set null,
  status text not null default 'Inscrit',
  progress integer not null default 0 check (progress between 0 and 100),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (contact_id, program_id, session_id)
);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  attendance_date date not null,
  period text not null check (period in ('Journée', 'Matin', 'Après-midi')),
  status text not null default 'Présent' check (status in ('Présent', 'Absent', 'Retard', 'Excusé')),
  justification text,
  signed_at timestamptz,
  signature_path text,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, contact_id, attendance_date, period)
);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  program_id uuid not null references public.programs(id) on delete cascade,
  module_id uuid references public.course_modules(id) on delete set null,
  title text not null,
  assessment_type text not null default 'Quiz',
  instructions text not null default '',
  passing_score numeric(6,2) not null default 50,
  max_score numeric(6,2) not null default 100,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assessment_submissions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  answer jsonb not null default '{}'::jsonb,
  score numeric(6,2),
  status text not null default 'À faire',
  feedback text not null default '',
  submitted_at timestamptz,
  graded_at timestamptz,
  graded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assessment_id, enrollment_id)
);

create table if not exists public.progress_records (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  status text not null default 'À faire',
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  last_accessed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (enrollment_id, lesson_id)
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  owner_type text not null,
  owner_id uuid,
  category text not null default 'Administratif',
  name text not null,
  storage_path text,
  mime_type text,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  status text not null default 'Disponible',
  template_key text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  method text not null default 'Virement',
  reference text,
  paid_at timestamptz not null default now(),
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  notification_type text not null default 'information',
  title text not null,
  body text not null default '',
  related_table text,
  related_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'contacts', 'companies', 'programs', 'sessions', 'trainers', 'course_modules',
    'lessons', 'enrollments', 'attendance_records', 'assessments',
    'assessment_submissions', 'progress_records', 'documents'
  ]
  loop
    execute format('drop trigger if exists %I on public.%I', table_name || '_set_updated_at', table_name);
    execute format(
      'create trigger %I before update on public.%I for each row execute procedure public.set_updated_at()',
      table_name || '_set_updated_at', table_name
    );
  end loop;
end
$$;

create index if not exists contacts_org_status_idx on public.contacts (organization_id, enrollment_status);
create index if not exists trainers_org_idx on public.trainers (organization_id);
create index if not exists sessions_org_dates_idx on public.sessions (organization_id, start_date, end_date);
create index if not exists enrollments_org_contact_idx on public.enrollments (organization_id, contact_id);
create index if not exists attendance_session_date_idx on public.attendance_records (session_id, attendance_date);
create index if not exists documents_owner_idx on public.documents (organization_id, owner_type, owner_id);
create index if not exists notifications_user_idx on public.notifications (user_id, read_at, created_at desc);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'trainers', 'course_modules', 'lessons', 'enrollments', 'attendance_records',
    'assessments', 'assessment_submissions', 'progress_records', 'documents',
    'payments', 'notifications'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_select', table_name);
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_insert', table_name);
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_update', table_name);
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_delete', table_name);
    execute format(
      'create policy %I on public.%I for select to authenticated using (private.is_org_admin(organization_id))',
      table_name || '_admin_select', table_name
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (private.is_org_admin(organization_id))',
      table_name || '_admin_insert', table_name
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (private.is_org_admin(organization_id)) with check (private.is_org_admin(organization_id))',
      table_name || '_admin_update', table_name
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (private.is_org_admin(organization_id))',
      table_name || '_admin_delete', table_name
    );
  end loop;
end
$$;

-- Trainers can read teaching data and manage attendance, grading and progress.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'trainers', 'course_modules', 'lessons', 'enrollments', 'attendance_records',
    'assessments', 'assessment_submissions', 'progress_records'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', table_name || '_staff_select', table_name);
    execute format(
      'create policy %I on public.%I for select to authenticated using (private.is_org_staff(organization_id))',
      table_name || '_staff_select', table_name
    );
  end loop;
end
$$;

drop policy if exists programs_staff_select on public.programs;
create policy programs_staff_select on public.programs
  for select to authenticated using (private.is_org_staff(organization_id));
drop policy if exists sessions_staff_select on public.sessions;
create policy sessions_staff_select on public.sessions
  for select to authenticated using (private.is_org_staff(organization_id));

drop policy if exists attendance_records_staff_insert on public.attendance_records;
create policy attendance_records_staff_insert on public.attendance_records
  for insert to authenticated with check (private.is_org_staff(organization_id));
drop policy if exists attendance_records_staff_update on public.attendance_records;
create policy attendance_records_staff_update on public.attendance_records
  for update to authenticated
  using (private.is_org_staff(organization_id))
  with check (private.is_org_staff(organization_id));

drop policy if exists assessment_submissions_staff_update on public.assessment_submissions;
create policy assessment_submissions_staff_update on public.assessment_submissions
  for update to authenticated
  using (private.is_org_staff(organization_id))
  with check (private.is_org_staff(organization_id));

drop policy if exists progress_records_staff_update on public.progress_records;
create policy progress_records_staff_update on public.progress_records
  for update to authenticated
  using (private.is_org_staff(organization_id))
  with check (private.is_org_staff(organization_id));

grant execute on function private.is_org_staff(uuid) to authenticated;
grant execute on function public.set_updated_at() to authenticated;
grant select, insert, update, delete on public.trainers to authenticated;
grant select, insert, update, delete on public.course_modules to authenticated;
grant select, insert, update, delete on public.lessons to authenticated;
grant select, insert, update, delete on public.enrollments to authenticated;
grant select, insert, update, delete on public.attendance_records to authenticated;
grant select, insert, update, delete on public.assessments to authenticated;
grant select, insert, update, delete on public.assessment_submissions to authenticated;
grant select, insert, update, delete on public.progress_records to authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, update, delete on public.payments to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;

-- Private object storage. Files are stored under `<organization_id>/...`.
insert into storage.buckets (id, name, public, file_size_limit)
values ('training-documents', 'training-documents', false, 20971520)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists training_documents_select on storage.objects;
create policy training_documents_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'training-documents'
    and (storage.foldername(name))[1] in (
      select organization_id::text
      from public.organization_members
      where user_id = (select auth.uid())
        and role::text in ('super_admin', 'owner', 'administrator', 'admin', 'trainer')
    )
  );

drop policy if exists training_documents_admin_insert on storage.objects;
create policy training_documents_admin_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'training-documents'
    and (storage.foldername(name))[1] in (
      select organization_id::text
      from public.organization_members
      where user_id = (select auth.uid())
        and role::text in ('super_admin', 'owner', 'administrator', 'admin')
    )
  );

drop policy if exists training_documents_admin_update on storage.objects;
create policy training_documents_admin_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'training-documents'
    and (storage.foldername(name))[1] in (
      select organization_id::text
      from public.organization_members
      where user_id = (select auth.uid())
        and role::text in ('super_admin', 'owner', 'administrator', 'admin')
    )
  );

drop policy if exists training_documents_admin_delete on storage.objects;
create policy training_documents_admin_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'training-documents'
    and (storage.foldername(name))[1] in (
      select organization_id::text
      from public.organization_members
      where user_id = (select auth.uid())
        and role::text in ('super_admin', 'owner', 'administrator', 'admin')
    )
  );
