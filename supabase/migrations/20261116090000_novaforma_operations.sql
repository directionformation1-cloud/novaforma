-- Novaforma: additional business modules. Apply after the three existing migrations.
begin;
create extension if not exists btree_gist;

alter table public.contacts add column if not exists contact_type text not null default 'Particulier',
  add column if not exists job_title text, add column if not exists consent_at timestamptz;
alter table public.opportunities add column if not exists contact_id uuid references public.contacts(id),
  add column if not exists program_id uuid references public.programs(id),
  add column if not exists probability integer not null default 20 check (probability between 0 and 100),
  add column if not exists notes text not null default '';
alter table public.programs add column if not exists internal_code text,
  add column if not exists target_audience text not null default '',
  add column if not exists access_conditions text not null default '',
  add column if not exists access_delay text not null default '',
  add column if not exists price_label text not null default '',
  add column if not exists teaching_methods text not null default '',
  add column if not exists evaluation_methods text not null default '',
  add column if not exists accessibility text not null default '',
  add column if not exists contact_info text not null default '',
  add column if not exists certification_code text,
  add column if not exists validation_status text not null default 'Brouillon',
  add column if not exists validated_at timestamptz;
alter table public.assessments add column if not exists phase text not null default 'Formative',
  add column if not exists time_limit integer not null default 0 check (time_limit >= 0),
  add column if not exists max_attempts integer not null default 3 check (max_attempts > 0),
  add column if not exists questions jsonb not null default '[]'::jsonb;
alter table public.invoices add column if not exists session_id uuid references public.sessions(id),
  add column if not exists lines jsonb not null default '[]'::jsonb,
  add column if not exists tax_rate numeric not null default 0 check (tax_rate between 0 and 100),
  add column if not exists issued_at timestamptz;

create table public.organization_settings (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null unique references public.organizations(id) on delete cascade,
  legal_name text not null default '', siret text not null default '', nda text not null default '', uai text not null default '',
  address text not null default '', email text not null default '', phone text not null default '',
  quality_contact text not null default '', disability_contact text not null default '',
  invoice_prefix text not null default 'FA', quote_prefix text not null default 'DV',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.funding_cases (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  reference text not null, funder text not null default 'Direct', contact_id uuid references public.contacts(id),
  company_id uuid references public.companies(id), session_id uuid references public.sessions(id),
  opportunity_id uuid references public.opportunities(id), requested numeric(12,2) not null default 0 check(requested >= 0),
  granted numeric(12,2) not null default 0 check(granted >= 0), personal_contribution numeric(12,2) not null default 0 check(personal_contribution >= 0),
  subrogation boolean not null default false, status text not null default 'Brouillon', notes text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(organization_id, reference)
);
create table public.rooms (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null, capacity integer not null default 12 check(capacity > 0), address text not null default '',
  accessible boolean not null default false, equipment text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.calendar_events (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null, session_id uuid references public.sessions(id) on delete cascade,
  trainer_id uuid references public.trainers(id), room_id uuid references public.rooms(id),
  starts_at timestamptz not null, ends_at timestamptz not null, kind text not null default 'Session',
  meeting_url text, notes text not null default '', cancelled boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check(ends_at > starts_at), unique(session_id, starts_at),
  exclude using gist (organization_id with =, room_id with =, tstzrange(starts_at, ends_at, '[)') with &&) where (room_id is not null and not cancelled),
  exclude using gist (organization_id with =, trainer_id with =, tstzrange(starts_at, ends_at, '[)') with &&) where (trainer_id is not null and not cancelled)
);
create table public.certifications (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  code text not null, title text not null, certifier text not null default '', expires_on date,
  source_url text, blocks text not null default '', status text not null default 'À vérifier',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(organization_id,code)
);
create table public.quality_items (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  indicator integer not null check(indicator between 1 and 33), title text not null, applicable boolean not null default true,
  status text not null default 'Non commencé', responsible text not null default '', due_date date,
  evidence_id uuid references public.documents(id), notes text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(organization_id,indicator)
);
create table public.quality_actions (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null, kind text not null default 'Amélioration', contact_id uuid references public.contacts(id),
  responsible text not null default '', due_date date, status text not null default 'Ouvert',
  description text not null default '', resolution text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.satisfaction_responses (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid references public.contacts(id), session_id uuid references public.sessions(id),
  phase text not null default 'À chaud', score integer not null check(score between 0 and 10), comment text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.communication_drafts (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid references public.contacts(id), channel text not null default 'E-mail', subject text not null,
  body text not null default '', status text not null default 'Brouillon',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check(status = 'Brouillon')
);
create table public.admission_steps (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  contact_id uuid not null references public.contacts(id) on delete cascade, position integer not null check(position between 1 and 11),
  title text not null, completed boolean not null default false, completed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(contact_id,position)
);
create table public.training_certificates (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade,
  enrollment_id uuid not null references public.enrollments(id), issued_on date not null default current_date,
  reference text not null, total_hours numeric not null check(total_hours > 0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(enrollment_id)
);

-- Reject cross-organization foreign keys, including references forged outside the UI.
create or replace function private.check_business_links() returns trigger language plpgsql set search_path = '' as $$
declare target text; key text; target_id uuid; target_org uuid;
begin
  foreach key in array array['contact_id','company_id','opportunity_id','program_id','module_id','session_id','trainer_id','room_id','evidence_id','enrollment_id','assessment_id','invoice_id','lesson_id'] loop
    if nullif(to_jsonb(new)->>key,'') is null then continue; end if;
    target := case key when 'contact_id' then 'contacts' when 'company_id' then 'companies' when 'opportunity_id' then 'opportunities'
      when 'program_id' then 'programs' when 'module_id' then 'course_modules' when 'session_id' then 'sessions'
      when 'trainer_id' then 'trainers' when 'room_id' then 'rooms' when 'evidence_id' then 'documents'
      when 'enrollment_id' then 'enrollments' when 'assessment_id' then 'assessments' when 'invoice_id' then 'invoices' when 'lesson_id' then 'lessons' end;
    target_id := (to_jsonb(new)->>key)::uuid;
    execute format('select organization_id from public.%I where id = $1',target) into target_org using target_id;
    if target_org is distinct from new.organization_id then raise exception 'Référence extérieure à votre organisme : %', key; end if;
  end loop;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['organization_settings','funding_cases','rooms','calendar_events','certifications','quality_items','quality_actions','satisfaction_responses','communication_drafts','admission_steps','training_certificates'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('create policy admin_access on public.%I for all to authenticated using (private.is_org_admin(organization_id)) with check (private.is_org_admin(organization_id))',t);
    execute format('grant select, insert, update, delete on public.%I to authenticated',t);
    execute format('create index on public.%I (organization_id)',t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',t);
  end loop;
  foreach t in array array['funding_cases','calendar_events','quality_items','quality_actions','satisfaction_responses','communication_drafts','admission_steps','training_certificates','opportunities','sessions','course_modules','lessons','enrollments','attendance_records','assessments','assessment_submissions','progress_records','invoices','payments'] loop
    execute format('create trigger check_business_links before insert or update on public.%I for each row execute function private.check_business_links()',t);
  end loop;
end $$;

create or replace function private.validate_program_publication() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.published and (new.validation_status <> 'Validé' or new.duration <= 0 or exists (
    select 1 from unnest(array[new.objectives,new.prerequisites,new.target_audience,new.access_conditions,new.access_delay,new.price_label,new.teaching_methods,new.evaluation_methods,new.accessibility,new.contact_info]) x where nullif(btrim(x),'') is null
  )) then raise exception 'Complétez les rubriques du programme et validez-le avant publication.'; end if;
  return new;
end $$;
create trigger validate_publication before insert or update on public.programs for each row execute function private.validate_program_publication();

create or replace function private.calculate_financial_lines() returns trigger language plpgsql set search_path = '' as $$
declare line jsonb; subtotal numeric:=0; qty numeric; price numeric;
begin
  if jsonb_typeof(new.lines)<>'array' then raise exception 'Lignes financières invalides.'; end if;
  if jsonb_array_length(new.lines)=0 then
    if new.status not in ('Brouillon','À signer','Annulée') then raise exception 'Ajoutez les lignes avant émission.'; end if;
    return new;
  end if;
  for line in select value from jsonb_array_elements(new.lines) loop
    qty:=(line->>'quantity')::numeric; price:=(line->>'unit_price')::numeric;
    if nullif(btrim(line->>'description'),'') is null or qty is null or price is null or qty<=0 or price<0
      or qty::text in ('NaN','Infinity','-Infinity') or price::text in ('NaN','Infinity','-Infinity') then raise exception 'Ligne financière invalide.'; end if;
    subtotal:=subtotal+round(qty*price,2);
  end loop;
  new.amount:=subtotal+round(subtotal*new.tax_rate/100,2);
  return new;
end $$;
create trigger calculate_financial_lines before insert or update on public.invoices for each row execute function private.calculate_financial_lines();

-- A signed attendance record is immutable; a presence mark is not a signature.
create or replace function private.protect_signed_attendance() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.signed_at is not null then raise exception 'Un émargement signé est verrouillé.'; end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger protect_signed_attendance before update or delete on public.attendance_records for each row execute function private.protect_signed_attendance();

-- Issue only invoices whose enrolled learners have certificates and signed evidence.
create or replace function private.check_invoice_issue() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.issued_at is not null and (
    new.amount is distinct from old.amount or new.lines is distinct from old.lines or new.customer is distinct from old.customer
    or new.reference is distinct from old.reference or new.session_id is distinct from old.session_id
    or new.tax_rate is distinct from old.tax_rate or new.type is distinct from old.type
    or new.issued_at is distinct from old.issued_at or new.organization_id is distinct from old.organization_id
  ) then raise exception 'Document émis verrouillé : établissez un avoir.'; end if;
  if new.type = 'Facture' and new.status not in ('Brouillon','À signer','Annulée') then
    if new.session_id is null or not exists(select 1 from public.enrollments e where e.session_id = new.session_id) then
      raise exception 'Sélectionnez une session avec des inscriptions.';
    end if;
    if exists(select 1 from public.enrollments e where e.session_id=new.session_id and e.status <> 'Annulé' and (
      not exists(select 1 from public.training_certificates c where c.enrollment_id=e.id)
      or not exists(select 1 from public.attendance_records a where a.session_id=e.session_id and a.contact_id=e.contact_id and a.signed_at is not null)
      or exists(select 1 from public.attendance_records a where a.session_id=e.session_id and a.contact_id=e.contact_id and a.signed_at is null)
    )) then raise exception 'Certificats et émargements signés requis pour chaque inscrit.'; end if;
    if not exists(select 1 from public.calendar_events ev where ev.session_id=new.session_id and not ev.cancelled) then
      raise exception 'Générez les créneaux de la session pour vérifier les présences.';
    end if;
    if exists(select 1 from public.enrollments e join public.calendar_events ev on ev.session_id=e.session_id and not ev.cancelled
      where e.session_id=new.session_id and e.status <> 'Annulé' and not exists(
        select 1 from public.attendance_records a where a.session_id=e.session_id and a.contact_id=e.contact_id
        and a.attendance_date=(ev.starts_at at time zone 'Europe/Paris')::date
        and a.period=case when extract(hour from ev.starts_at at time zone 'Europe/Paris') < 12 then 'Matin' else 'Après-midi' end
        and a.signed_at is not null
      )) then raise exception 'Des demi-journées planifiées ne disposent pas de preuves signées.'; end if;
    new.issued_at := coalesce(new.issued_at,now());
  end if;
  return new;
end $$;
create trigger check_invoice_issue before insert or update on public.invoices for each row execute function private.check_invoice_issue();

create or replace function public.record_invoice_payment(p_invoice_id uuid, p_amount numeric, p_method text, p_reference text)
returns public.payments language plpgsql security invoker set search_path = '' as $$
declare inv public.invoices; paid numeric; receipt public.payments;
begin
  select * into inv from public.invoices where id=p_invoice_id for update;
  if inv.id is null or not private.is_org_admin(inv.organization_id) then raise exception 'Facture inaccessible.'; end if;
  if inv.type <> 'Facture' or inv.issued_at is null or inv.status='Annulée' then raise exception 'Émettez la facture avant de saisir un règlement.'; end if;
  select coalesce(sum(amount),0) into paid from public.payments where invoice_id=inv.id;
  if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount,2) or p_amount > inv.amount-paid then raise exception 'Montant supérieur au solde ou invalide.'; end if;
  insert into public.payments(organization_id,invoice_id,amount,method,reference,recorded_by) values(inv.organization_id,inv.id,p_amount,p_method,p_reference,auth.uid()) returning * into receipt;
  update public.invoices set status=case when paid+p_amount >= inv.amount then 'Payée' else 'Part. payée' end where id=inv.id;
  return receipt;
end $$;
revoke all on function public.record_invoice_payment(uuid,numeric,text,text) from public,anon;
grant execute on function public.record_invoice_payment(uuid,numeric,text,text) to authenticated;

create or replace function public.generate_session_slots(p_session_id uuid, p_room_id uuid default null, p_excluded date[] default '{}')
returns integer language plpgsql security invoker set search_path = '' as $$
declare s public.sessions; inserted_count integer;
begin
  select * into s from public.sessions where id=p_session_id for update;
  if s.id is null or not private.is_org_admin(s.organization_id) then raise exception 'Session inaccessible.'; end if;
  if s.start_date is null or s.end_date is null or s.end_date<s.start_date or s.end_date-s.start_date>730 then
    raise exception 'Dates de session invalides (deux ans maximum).';
  end if;
  if p_room_id is not null and not exists(select 1 from public.rooms where id=p_room_id and organization_id=s.organization_id) then raise exception 'Salle inaccessible.'; end if;
  insert into public.calendar_events(organization_id,title,session_id,trainer_id,room_id,starts_at,ends_at,kind)
  select s.organization_id, s.title || ' · ' || v.period, s.id, s.trainer_id, p_room_id,
    (d.day::date + v.start_time) at time zone 'Europe/Paris',
    (d.day::date + v.end_time) at time zone 'Europe/Paris', 'Session'
  from generate_series(s.start_date::timestamp,s.end_date::timestamp,interval '1 day') d(day)
  cross join (values ('Matin',time '09:00',time '12:30'),('Après-midi',time '13:30',time '17:00')) v(period,start_time,end_time)
  where extract(isodow from d.day)<6 and not (d.day::date=any(coalesce(p_excluded,'{}'::date[])))
  on conflict (session_id,starts_at) do nothing;
  get diagnostics inserted_count = row_count;
  return inserted_count;
end $$;
revoke all on function public.generate_session_slots(uuid,uuid,date[]) from public,anon;
grant execute on function public.generate_session_slots(uuid,uuid,date[]) to authenticated;

create or replace function private.validate_payment() returns trigger language plpgsql set search_path = '' as $$
declare inv public.invoices; paid numeric;
begin
  if tg_op <> 'INSERT' then raise exception 'Un règlement reçu ne se réécrit pas : utilisez une correction comptable.'; end if;
  select * into inv from public.invoices where id=new.invoice_id for update;
  if inv.issued_at is null or inv.type <> 'Facture' or inv.status='Annulée' then raise exception 'Émettez la facture avant le règlement.'; end if;
  select coalesce(sum(amount),0) into paid from public.payments where invoice_id=inv.id;
  if new.amount<=0 or new.amount>inv.amount-paid then raise exception 'Montant supérieur au solde ou invalide.'; end if;
  return new;
end $$;
create trigger validate_payment before insert or update or delete on public.payments for each row execute function private.validate_payment();

create or replace function private.sync_invoice_balance() returns trigger language plpgsql set search_path = '' as $$
begin
  update public.invoices set status=case when amount <= (select sum(p.amount) from public.payments p where p.invoice_id=new.invoice_id) then 'Payée' else 'Part. payée' end where id=new.invoice_id;
  return new;
end $$;
create trigger sync_invoice_balance after insert on public.payments for each row execute function private.sync_invoice_balance();

create or replace function private.protect_issued_invoice_delete() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.issued_at is not null then raise exception 'Un document émis doit être conservé.'; end if;
  return old;
end $$;
create trigger protect_issued_invoice_delete before delete on public.invoices for each row execute function private.protect_issued_invoice_delete();

create or replace function private.validate_teaching_links() returns trigger language plpgsql set search_path = '' as $$
declare related uuid; max_grade numeric;
begin
  if tg_table_name='assessments' then
    if new.module_id is not null then
      select program_id into related from public.course_modules where id=new.module_id;
      if related is distinct from new.program_id then raise exception 'Le module appartient à une autre formation.'; end if;
    end if;
    if new.passing_score<0 or new.passing_score>100 or new.max_score<=0 or jsonb_typeof(new.questions)<>'array' then raise exception 'Évaluation invalide.'; end if;
  elsif tg_table_name='enrollments' then
    if new.session_id is not null then
      select program_id into related from public.sessions where id=new.session_id;
      if related is distinct from new.program_id then raise exception 'La session appartient à une autre formation.'; end if;
    end if;
  elsif tg_table_name='assessment_submissions' then
    select program_id,max_score into related,max_grade from public.assessments where id=new.assessment_id;
    if not exists(select 1 from public.enrollments where id=new.enrollment_id and program_id=related) then raise exception 'Cette inscription ne correspond pas à la formation évaluée.'; end if;
    if new.score<0 or new.score>max_grade then raise exception 'Note hors barème.'; end if;
  end if;
  return new;
end $$;
create trigger teaching_links before insert or update on public.assessments for each row execute function private.validate_teaching_links();
create trigger teaching_links before insert or update on public.enrollments for each row execute function private.validate_teaching_links();
create trigger teaching_links before insert or update on public.assessment_submissions for each row execute function private.validate_teaching_links();

alter table public.attendance_records add column if not exists evidence_uploaded_at timestamptz;
create or replace function private.validate_attendance_evidence() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.signed_at is not null then
    if new.signature_path is null or split_part(new.signature_path,'/',1)<>new.organization_id::text
      or not exists(select 1 from storage.objects where bucket_id='training-documents' and name=new.signature_path) then raise exception 'Joignez une preuve signée stockée dans votre organisme.'; end if;
    if new.signed_at>now() then raise exception 'La signature ne peut pas être datée dans le futur.'; end if;
    new.evidence_uploaded_at:=coalesce(new.evidence_uploaded_at,now());
  end if;
  return new;
end $$;
create trigger validate_attendance_evidence before insert or update on public.attendance_records for each row execute function private.validate_attendance_evidence();

alter table public.alerts add column if not exists source_key text;
create unique index alerts_source_unique on public.alerts(organization_id,source_key) where source_key is not null;
create or replace function public.scan_business_deadlines(p_organization_id uuid) returns integer
language plpgsql security invoker set search_path = '' as $$
declare inserted_count integer;
begin
  if not private.is_org_admin(p_organization_id) then raise exception 'Accès refusé.'; end if;
  insert into public.alerts(organization_id,title,detail,level,module,due_date,source_key)
  select p_organization_id,'Facture échue : '||reference,customer,'Important','Finance',due_date,'invoice:'||id::text
    from public.invoices i where organization_id=p_organization_id and type='Facture' and issued_at is not null
    and status not in ('Payée','Annulée') and due_date<current_date
    and amount>(select coalesce(sum(amount),0) from public.payments where invoice_id=i.id)
  union all
  select p_organization_id,'Échéance qualité : '||title,responsible,'À surveiller','Qualité',due_date,'quality:'||id::text
    from public.quality_items where organization_id=p_organization_id and applicable and status<>'Validé' and due_date<=current_date+30
  union all
  select p_organization_id,'Certification à renouveler : '||code,title,'Important','Référentiels',expires_on,'certification:'||id::text
    from public.certifications where organization_id=p_organization_id and expires_on<=current_date+30
  on conflict (organization_id,source_key) where source_key is not null do nothing;
  get diagnostics inserted_count = row_count;
  return inserted_count;
end $$;
revoke all on function public.scan_business_deadlines(uuid) from public,anon;
grant execute on function public.scan_business_deadlines(uuid) to authenticated;

-- Central database audit for the new modules; no client can rewrite these entries.
create or replace function private.business_audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare org uuid; row_id uuid;
begin
  if tg_op='DELETE' then org:=old.organization_id; row_id:=old.id; else org:=new.organization_id; row_id:=new.id; end if;
  insert into public.audit_entries(organization_id,action,actor,occurred_at)
  values(org, tg_table_name || ' · ' || tg_op || ' · ' || row_id::text, coalesce(auth.uid()::text,'Système'),now());
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
create or replace function private.deny_audit_change() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'Le journal d’audit ne peut pas être modifié ou supprimé.'; end $$;
create trigger immutable_audit before update or delete on public.audit_entries for each row execute function private.deny_audit_change();
do $$ declare t text; begin
  foreach t in array array['contacts','companies','opportunities','programs','sessions','invoices','payments','assessments','assessment_submissions','course_modules','lessons','attendance_records','organization_settings','funding_cases','rooms','calendar_events','certifications','quality_items','quality_actions','satisfaction_responses','communication_drafts','admission_steps','training_certificates'] loop
    execute format('create trigger business_audit after insert or update or delete on public.%I for each row execute function private.business_audit()',t);
  end loop;
end $$;
commit;
