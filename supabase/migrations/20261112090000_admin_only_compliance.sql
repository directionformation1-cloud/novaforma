-- FormaPilot: admin-only regulatory workflow.
-- Apply after 20261111230000_initial_schema.sql.

create table if not exists public.client_centers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  legal_name text,
  legal_form text,
  siret text,
  city text,
  contact_name text,
  contact_email text,
  phone text,
  assigned_to text,
  nda text,
  uai text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.compliance_steps (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  center_id uuid not null references public.client_centers(id) on delete cascade,
  step_key text not null check (step_key in ('company', 'nda', 'qualiopi', 'uai', 'certification', 'edof', 'compliance')),
  status text not null default 'À démarrer',
  deadline date,
  notes text not null default '',
  tasks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (center_id, step_key)
);

create table if not exists public.compliance_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  center_id uuid not null references public.client_centers(id) on delete cascade,
  step_key text not null,
  name text not null,
  storage_path text,
  status text not null default 'À vérifier',
  added_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.compliance_audit (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  center_id uuid references public.client_centers(id) on delete cascade,
  action text not null,
  actor_id uuid references auth.users(id),
  actor_name text,
  created_at timestamptz not null default now()
);

alter table public.client_centers enable row level security;
alter table public.compliance_steps enable row level security;
alter table public.compliance_documents enable row level security;
alter table public.compliance_audit enable row level security;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'client_centers', 'compliance_steps', 'compliance_documents', 'compliance_audit'
  ]
  loop
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_select', table_name);
    execute format(
      'create policy %I on public.%I for select to authenticated using (private.is_org_admin(organization_id))',
      table_name || '_admin_select', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_insert', table_name);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (private.is_org_admin(organization_id))',
      table_name || '_admin_insert', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_update', table_name);
    execute format(
      'create policy %I on public.%I for update to authenticated using (private.is_org_admin(organization_id)) with check (private.is_org_admin(organization_id))',
      table_name || '_admin_update', table_name
    );
    execute format('drop policy if exists %I on public.%I', table_name || '_admin_delete', table_name);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (private.is_org_admin(organization_id))',
      table_name || '_admin_delete', table_name
    );
  end loop;
end
$$;

-- The previous application allowed every organization member to mutate business data.
-- This product is admin-only, so replace those policies with administrator policies.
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
    execute format('drop policy if exists %I on public.%I', table_name || '_insert_member', table_name);
    execute format('drop policy if exists %I on public.%I', table_name || '_update_member', table_name);
    execute format('drop policy if exists %I on public.%I', table_name || '_delete_member', table_name);

    execute format(
      'create policy %I on public.%I for select to authenticated using (private.is_org_admin(organization_id))',
      table_name || '_select_admin', table_name
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (private.is_org_admin(organization_id))',
      table_name || '_insert_admin', table_name
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (private.is_org_admin(organization_id)) with check (private.is_org_admin(organization_id))',
      table_name || '_update_admin', table_name
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (private.is_org_admin(organization_id))',
      table_name || '_delete_admin', table_name
    );
  end loop;
end
$$;

grant select, insert, update, delete on public.client_centers to authenticated;
grant select, insert, update, delete on public.compliance_steps to authenticated;
grant select, insert, update, delete on public.compliance_documents to authenticated;
grant select, insert, update, delete on public.compliance_audit to authenticated;
