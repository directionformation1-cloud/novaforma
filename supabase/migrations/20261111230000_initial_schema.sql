create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'member_role') then
    create type public.member_role as enum (
      'owner', 'administrator', 'commercial', 'trainer', 'learner', 'company', 'funder'
    );
  end if;
end
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  email text,
  phone text,
  address text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.member_role not null default 'learner',
  created_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  company text,
  status text not null default 'Prospect',
  program text,
  progress integer not null default 0 check (progress between 0 and 100),
  funding text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  contact text,
  email text,
  learners integer not null default 0,
  revenue numeric(12,2) not null default 0,
  status text not null default 'Prospect',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  company text,
  value numeric(12,2) not null default 0,
  stage text not null default 'Nouveau',
  owner_name text,
  next_action date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  category text,
  duration integer not null default 1,
  format text not null default 'Présentiel',
  learners integer not null default 0,
  modules integer not null default 1,
  published boolean not null default false,
  color text not null default '#6d5dfc',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  program text,
  trainer text,
  start_date date,
  end_date date,
  place text,
  learners integer not null default 0,
  attendance integer not null default 0 check (attendance between 0 and 100),
  status text not null default 'Brouillon',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  reference text not null,
  customer text not null,
  amount numeric(12,2) not null default 0,
  due_date date,
  status text not null default 'Brouillon',
  type text not null default 'Facture',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, reference)
);

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  detail text,
  level text not null default 'À surveiller',
  module text,
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  action text not null,
  actor text,
  occurred_at timestamptz not null default now(),
  hash text,
  created_at timestamptz not null default now()
);

create or replace function private.is_org_member(target_organization_id uuid)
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
  );
$$;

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
      and role in ('owner', 'administrator')
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_organization_id uuid;
  organization_name text;
begin
  organization_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'organization_name'), ''),
    'Mon organisme'
  );

  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = excluded.full_name,
    updated_at = now();

  insert into public.organizations (name, email, created_by)
  values (organization_name, new.email, new.id)
  returning id into new_organization_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (new_organization_id, new.id, 'owner');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.contacts enable row level security;
alter table public.companies enable row level security;
alter table public.opportunities enable row level security;
alter table public.programs enable row level security;
alter table public.sessions enable row level security;
alter table public.invoices enable row level security;
alter table public.alerts enable row level security;
alter table public.audit_entries enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "organizations_select_member" on public.organizations;
create policy "organizations_select_member" on public.organizations
  for select to authenticated
  using (private.is_org_member(id));

drop policy if exists "organizations_update_admin" on public.organizations;
create policy "organizations_update_admin" on public.organizations
  for update to authenticated
  using (private.is_org_admin(id))
  with check (private.is_org_admin(id));

drop policy if exists "memberships_select_member" on public.organization_members;
create policy "memberships_select_member" on public.organization_members
  for select to authenticated
  using (private.is_org_member(organization_id));

drop policy if exists "memberships_insert_admin" on public.organization_members;
create policy "memberships_insert_admin" on public.organization_members
  for insert to authenticated
  with check (private.is_org_admin(organization_id));

drop policy if exists "memberships_update_admin" on public.organization_members;
create policy "memberships_update_admin" on public.organization_members
  for update to authenticated
  using (private.is_org_admin(organization_id))
  with check (private.is_org_admin(organization_id));

drop policy if exists "memberships_delete_admin" on public.organization_members;
create policy "memberships_delete_admin" on public.organization_members
  for delete to authenticated
  using (private.is_org_admin(organization_id));

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'contacts', 'companies', 'opportunities', 'programs',
    'sessions', 'invoices', 'alerts', 'audit_entries'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', table_name || '_select_member', table_name);
    execute format(
      'create policy %I on public.%I for select to authenticated using (private.is_org_member(organization_id))',
      table_name || '_select_member', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_insert_member', table_name);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (private.is_org_member(organization_id))',
      table_name || '_insert_member', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_update_member', table_name);
    execute format(
      'create policy %I on public.%I for update to authenticated using (private.is_org_member(organization_id)) with check (private.is_org_member(organization_id))',
      table_name || '_update_member', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_delete_member', table_name);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (private.is_org_member(organization_id))',
      table_name || '_delete_member', table_name
    );
  end loop;
end
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_org_member(uuid) to authenticated;
grant execute on function private.is_org_admin(uuid) to authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, update on public.organizations to authenticated;
grant select, insert, update, delete on public.organization_members to authenticated;
grant select, insert, update, delete on public.contacts to authenticated;
grant select, insert, update, delete on public.companies to authenticated;
grant select, insert, update, delete on public.opportunities to authenticated;
grant select, insert, update, delete on public.programs to authenticated;
grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, update, delete on public.invoices to authenticated;
grant select, insert, update, delete on public.alerts to authenticated;
grant select, insert, update, delete on public.audit_entries to authenticated;
