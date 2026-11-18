-- Keep account request verification in sync with Supabase Auth, including
-- accounts created before the verification mirror column existed.

update public.account_requests r
set email_verified_at = u.email_confirmed_at,
    updated_at = now()
from auth.users u
where u.id = r.id
  and r.email_verified_at is null
  and u.email_confirmed_at is not null;

create or replace function public.approve_account_request(p_request_id uuid)
returns public.account_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.account_requests;
  confirmed_at timestamptz;
begin
  if not private.is_platform_admin() then
    raise exception 'Seul un administrateur de plateforme peut approuver un compte.';
  end if;

  select * into request_row
  from public.account_requests
  where id = p_request_id
  for update;

  if not found then raise exception 'Demande de compte introuvable.'; end if;
  if request_row.status <> 'pending' then raise exception 'Cette demande a déjà été traitée.'; end if;

  select email_confirmed_at into confirmed_at
  from auth.users
  where id = p_request_id;

  if confirmed_at is null then
    raise exception 'L’adresse e-mail doit être vérifiée avant approbation.';
  end if;

  update public.account_requests
  set status = 'approved',
      email_verified_at = confirmed_at,
      reviewed_by = (select auth.uid()),
      reviewed_at = now(),
      rejection_reason = null,
      suspension_reason = null,
      updated_at = now()
  where id = p_request_id
  returning * into request_row;

  insert into public.platform_audit_events
    (request_id, actor_id, action, previous_status, new_status)
  values (p_request_id, (select auth.uid()), 'approved', 'pending', 'approved');

  return request_row;
end;
$$;

grant execute on function public.approve_account_request(uuid) to authenticated;

