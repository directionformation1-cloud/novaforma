-- Public account requests with explicit platform-administrator approval.

alter table public.profiles
  add column if not exists is_platform_admin boolean not null default false;

-- Preserve access for administrators that existed before this workflow.
update public.profiles p
set is_platform_admin = true
where exists (
  select 1
  from public.organization_members m
  where m.user_id = p.id
    and m.role::text in ('super_admin', 'administrator', 'admin')
);

-- Older installations often only have an owner role. Keep one earliest owner as
-- the platform administrator so the approval queue is never orphaned.
update public.profiles
set is_platform_admin = true
where id = (
  select p.id
  from public.profiles p
  join public.organization_members m on m.user_id = p.id
  where m.role::text = 'owner'
    and not exists (select 1 from public.profiles where is_platform_admin)
  order by p.created_at
  limit 1
);

create table if not exists public.account_requests (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  organization_name text not null,
  phone text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists account_requests_status_created_idx
  on public.account_requests (status, created_at desc);

create or replace function private.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select is_platform_admin
    from public.profiles
    where id = (select auth.uid())
  ), false);
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  bootstrap_admin boolean;
  new_organization_id uuid;
  requested_organization_name text;
  requested_full_name text;
begin
  perform pg_advisory_xact_lock(hashtext('novaforma-bootstrap-platform-admin'));

  requested_organization_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'organization_name'), ''),
    'Mon organisme'
  );
  requested_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );

  -- The first account on a fresh installation is the bootstrap administrator.
  select not exists (select 1 from public.profiles where is_platform_admin)
  into bootstrap_admin;

  insert into public.profiles (id, email, full_name, phone, is_platform_admin)
  values (
    new.id,
    coalesce(new.email, ''),
    requested_full_name,
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    bootstrap_admin
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = excluded.full_name,
    phone = excluded.phone,
    updated_at = now();

  insert into public.account_requests (
    id, email, full_name, organization_name, phone, status,
    reviewed_by, reviewed_at
  )
  values (
    new.id,
    coalesce(new.email, ''),
    requested_full_name,
    requested_organization_name,
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    case when bootstrap_admin then 'approved' else 'pending' end,
    case when bootstrap_admin then new.id else null end,
    case when bootstrap_admin then now() else null end
  )
  on conflict (id) do nothing;

  if bootstrap_admin then
    insert into public.organizations (name, email, phone, created_by)
    values (
      requested_organization_name,
      new.email,
      nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
      new.id
    )
    returning id into new_organization_id;

    insert into public.organization_members (organization_id, user_id, role)
    values (new_organization_id, new.id, 'owner');
  end if;

  return new;
end;
$$;

create or replace function public.approve_account_request(p_request_id uuid)
returns public.account_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.account_requests;
  new_organization_id uuid;
begin
  if not private.is_platform_admin() then
    raise exception 'Seul un administrateur de plateforme peut approuver un compte.';
  end if;

  select * into request_row
  from public.account_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Demande de compte introuvable.';
  end if;
  if request_row.status <> 'pending' then
    raise exception 'Cette demande a déjà été traitée.';
  end if;

  insert into public.organizations (name, email, phone, created_by)
  values (request_row.organization_name, request_row.email, request_row.phone, request_row.id)
  returning id into new_organization_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (new_organization_id, request_row.id, 'owner');

  update public.account_requests
  set status = 'approved', reviewed_by = (select auth.uid()), reviewed_at = now(),
      rejection_reason = null, updated_at = now()
  where id = p_request_id
  returning * into request_row;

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
begin
  if not private.is_platform_admin() then
    raise exception 'Seul un administrateur de plateforme peut refuser un compte.';
  end if;

  update public.account_requests
  set status = 'rejected', reviewed_by = (select auth.uid()), reviewed_at = now(),
      rejection_reason = nullif(trim(p_reason), ''), updated_at = now()
  where id = p_request_id and status = 'pending'
  returning * into request_row;

  if not found then
    raise exception 'Demande introuvable ou déjà traitée.';
  end if;
  return request_row;
end;
$$;

alter table public.account_requests enable row level security;

drop policy if exists account_requests_select_own_or_admin on public.account_requests;
create policy account_requests_select_own_or_admin on public.account_requests
  for select to authenticated
  using (id = (select auth.uid()) or private.is_platform_admin());

grant execute on function private.is_platform_admin() to authenticated;
grant execute on function public.approve_account_request(uuid) to authenticated;
grant execute on function public.reject_account_request(uuid, text) to authenticated;
grant select on public.account_requests to authenticated;

-- The legacy own-profile policy is row-scoped, not column-scoped. Prevent a
-- user from promoting themselves through the new administrative flag.
revoke update on public.profiles from authenticated;
grant update (email, full_name, phone, updated_at) on public.profiles to authenticated;

