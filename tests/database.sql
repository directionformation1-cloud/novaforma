\set ON_ERROR_STOP on
-- Test only: runs against an empty, disposable PostgreSQL database with Supabase stubs.
create schema test;
grant usage on schema test to authenticated;
create function test.expect_error(statement text, fragment text) returns void language plpgsql as $$
declare message text;
begin
  begin execute statement;
  exception when others then
    get stacked diagnostics message = message_text;
    if position(fragment in message)>0 then return; end if;
    raise exception 'Unexpected error: % (expected %)', message, fragment;
  end;
  raise exception 'Expected failure did not occur: %',statement;
end $$;
grant execute on function test.expect_error(text,text) to authenticated;

insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
  ('10000000-0000-0000-0000-000000000001','platform@example.invalid',now(),'{"full_name":"Platform Admin","organization_name":"Novaforma"}'),
  ('10000000-0000-0000-0000-000000000002','owner-one@example.invalid',now(),'{"full_name":"Owner One","organization_name":"Organization One"}'),
  ('10000000-0000-0000-0000-000000000003','learner@example.invalid',now(),'{"full_name":"Learner","organization_name":"Pending"}'),
  ('10000000-0000-0000-0000-000000000004','owner-two@example.invalid',now(),'{"full_name":"Owner Two","organization_name":"Organization Two"}');
-- Installation-only operation: the first platform administrator is designated
-- explicitly, never inferred from public signup order.
update public.profiles set is_platform_admin=true where id='10000000-0000-0000-0000-000000000001';
update public.account_requests set status='active', reviewed_by=id, reviewed_at=now()
where id='10000000-0000-0000-0000-000000000001';
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',false);
select public.approve_account_request('10000000-0000-0000-0000-000000000002');
select public.approve_account_request('10000000-0000-0000-0000-000000000004');
select public.record_account_invitation('10000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001',false);
select public.record_account_invitation('10000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000001',false);
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',false);
select test.expect_error('select public.complete_organization_onboarding(''{"legal_name":"Too Early"}''::jsonb)','accepter votre invitation');
select public.accept_account_invitation();
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000004',false);
select public.accept_account_invitation();
do $$ begin
  assert (select is_platform_admin from public.profiles where id='10000000-0000-0000-0000-000000000001'), 'First account was not bootstrapped as platform administrator';
  assert (select status='approved' from public.account_requests where id='10000000-0000-0000-0000-000000000002'), 'Account approval did not update the request';
  assert (select count(*) from public.organization_members where user_id='10000000-0000-0000-0000-000000000001')=0, 'Platform administrator leaked into a client organization';
  assert (select count(*) from public.organization_members where user_id='10000000-0000-0000-0000-000000000002')=0, 'Approval provisioned an organization before onboarding';
end $$;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',false);
select public.complete_organization_onboarding('{"legal_name":"Organization One","activity_type":"organisme_formation","siret":"12345678901234","address":"1 rue Test","postal_code":"75001","city":"Paris","director_name":"Owner One","phone":"0102030405","email":"contact@one.example","vat_status":null}'::jsonb);
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000004',false);
select public.complete_organization_onboarding('{"legal_name":"Organization Two","activity_type":"cfa","siret":"98765432109876","address":"2 rue Test","postal_code":"69001","city":"Lyon","director_name":"Owner Two","phone":"0102030406","email":"contact@two.example"}'::jsonb);
select organization_id as org1 from public.organization_members where user_id='10000000-0000-0000-0000-000000000002' \gset
select organization_id as org2 from public.organization_members where user_id='10000000-0000-0000-0000-000000000004' \gset
select set_config('test.org1', :'org1', false),set_config('test.org2', :'org2', false);
select test.expect_error('insert into public.organizations(name,legal_name,siret,created_by) values(''Duplicate One'',''Organization One'',''12345678901234'',''10000000-0000-0000-0000-000000000002'')','existe déjà');
select test.expect_error('insert into public.account_requests(email,full_name,organization_name) values(''OWNER-ONE@example.invalid'',''Duplicate'',''Duplicate'')','duplicate key');
insert into public.organization_members(organization_id,user_id,role) values(:'org1','10000000-0000-0000-0000-000000000003','learner');
update public.account_requests set status='active', organization_id=:'org1', onboarding_completed_at=now()
where id='10000000-0000-0000-0000-000000000003';
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',false);
do $$ begin
  assert current_setting('test.org1') <> current_setting('test.org2'), 'Onboarding created the same organization twice';
  assert (select count(*) from public.organization_members where user_id='10000000-0000-0000-0000-000000000002')=1, 'Owner one has an unexpected membership count';
  assert private.is_org_member(current_setting('test.org1')::uuid), 'Owner one is not recognized in organization one';
  assert not private.is_org_member(current_setting('test.org2')::uuid), 'Owner one is incorrectly recognized in organization two';
end $$;

-- Fixtures from another organization, used to exercise RLS and relation checks.
insert into public.contacts(id,organization_id,name) values('20000000-0000-0000-0000-000000000002',:'org2','Foreign contact');
set session authorization authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',false);
insert into public.contacts(id,organization_id,name) values('20000000-0000-0000-0000-000000000001',:'org1','Local contact');
select test.expect_error(format('insert into public.rooms(organization_id,name) values(%L,%L)',current_setting('test.org2'),'Forbidden'),'row-level security');
do $$ declare visible_count integer; begin
  select count(*) into visible_count from public.contacts;
  assert visible_count=1, format('RLS visible contact count was %s instead of 1; policies=%s', visible_count,
    (select string_agg(policyname || ':' || coalesce(qual, ''), ';') from pg_policies where schemaname='public' and tablename='contacts'))
    || format('; current_user=%s session_user=%s rows=%s', current_user, session_user, (select string_agg(organization_id::text || ':' || private.is_org_admin(organization_id)::text, ';') from public.contacts));
end $$;

select test.expect_error(format('insert into public.funding_cases(organization_id,reference,contact_id) values(%L,%L,%L)',current_setting('test.org1'),'FOREIGN','20000000-0000-0000-0000-000000000002'),'extérieure');

select test.expect_error(format('insert into public.programs(organization_id,title,published) values(%L,%L,true)',current_setting('test.org1'),'Incomplete'),'Complétez');
insert into public.programs(id,organization_id,title,duration,objectives,prerequisites,target_audience,access_conditions,access_delay,price_label,teaching_methods,evaluation_methods,accessibility,contact_info,validation_status,published)
values('30000000-0000-0000-0000-000000000001',:'org1','Complete',14,'Objectives','None','Adults','Application','Seven days','100 EUR','Practice','Quiz','Contact us','Training team','Validé',true);
insert into public.trainers(id,organization_id,name) values('40000000-0000-0000-0000-000000000001',:'org1','Trainer');
insert into public.rooms(id,organization_id,name) values('50000000-0000-0000-0000-000000000001',:'org1','Room');
insert into public.sessions(id,organization_id,title,program_id,trainer_id,start_date,end_date)
values('60000000-0000-0000-0000-000000000001',:'org1','Session','30000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','2026-11-13','2026-11-17');
select public.generate_session_slots('60000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001',array['2026-11-16'::date]);
do $$ begin assert (select count(*) from public.calendar_events)=4, 'Wrong weekday/holiday generation'; end $$;
select public.generate_session_slots('60000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001',array['2026-11-16'::date]);
do $$ begin assert (select count(*) from public.calendar_events)=4, 'Slot generation not idempotent'; end $$;
select test.expect_error(format('insert into public.calendar_events(organization_id,title,room_id,starts_at,ends_at) values(%L,%L,%L,%L,%L)',current_setting('test.org1'),'Room conflict','50000000-0000-0000-0000-000000000001','2026-11-13 10:00+01','2026-11-13 11:00+01'),'exclusion constraint');
select test.expect_error(format('insert into public.calendar_events(organization_id,title,trainer_id,starts_at,ends_at) values(%L,%L,%L,%L,%L)',current_setting('test.org1'),'Trainer conflict','40000000-0000-0000-0000-000000000001','2026-11-13 10:00+01','2026-11-13 11:00+01'),'exclusion constraint');
-- Boundary-adjacent reservations must be allowed.
insert into public.calendar_events(organization_id,title,room_id,starts_at,ends_at) values(:'org1','Adjacent','50000000-0000-0000-0000-000000000001','2026-11-13 12:30+01','2026-11-13 13:30+01');

insert into public.enrollments(id,organization_id,contact_id,program_id,session_id)
values('70000000-0000-0000-0000-000000000001',:'org1','20000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','60000000-0000-0000-0000-000000000001');
insert into public.invoices(id,organization_id,reference,customer,session_id,amount,lines)
values('80000000-0000-0000-0000-000000000001',:'org1','FA-TEST-1','Client','60000000-0000-0000-0000-000000000001',999,'[{"description":"Training","quantity":1,"unit_price":100}]');
do $$ begin assert (select amount=100 from public.invoices where reference='FA-TEST-1'), 'Database did not recalculate financial lines'; end $$;
select test.expect_error('update public.invoices set status=''Émise'' where reference=''FA-TEST-1''','Certificats');
select test.expect_error('select public.record_invoice_payment(''80000000-0000-0000-0000-000000000001'',10,''Virement'',''early'')','Émettez');

insert into public.training_certificates(organization_id,enrollment_id,reference,total_hours)
values(:'org1','70000000-0000-0000-0000-000000000001','CERT-1',14);
-- Insert an isolated storage object representing an already signed PDF scan.
insert into storage.objects(bucket_id,name) values('training-documents',:'org1'||'/attendance/test.pdf');
insert into public.attendance_records(organization_id,session_id,contact_id,attendance_date,period,status,signature_path,signed_at)
select :'org1','60000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001',d,period,'Présent',:'org1'||'/attendance/test.pdf','2026-11-13 08:00+01'
from (values ('2026-11-13'::date),('2026-11-17'::date)) dates(d) cross join (values('Matin'),('Après-midi')) periods(period);
select test.expect_error('update public.attendance_records set status=''Absent''','verrouillé');
select test.expect_error('delete from public.attendance_records','verrouillé');
update public.invoices set status='Émise' where reference='FA-TEST-1';
do $$ begin assert (select issued_at is not null from public.invoices where reference='FA-TEST-1'), 'Invoice was not issued'; end $$;
select test.expect_error('update public.invoices set customer=''Tampered'' where reference=''FA-TEST-1''','verrouillé');
select test.expect_error('delete from public.invoices where reference=''FA-TEST-1''','conservé');
select public.record_invoice_payment('80000000-0000-0000-0000-000000000001',40,'Virement','partial');
do $$ begin assert (select status='Part. payée' from public.invoices where reference='FA-TEST-1'), 'Partial balance wrong'; end $$;
select test.expect_error('select public.record_invoice_payment(''80000000-0000-0000-0000-000000000001'',61,''Virement'',''overpay'')','solde');
select public.record_invoice_payment('80000000-0000-0000-0000-000000000001',60,'Virement','final');
do $$ begin assert (select status='Payée' from public.invoices where reference='FA-TEST-1'), 'Paid balance wrong'; end $$;
select test.expect_error('delete from public.audit_entries','supprimé');

insert into public.quality_items(organization_id,indicator,title,due_date) values(:'org1',1,'Upcoming',current_date);
select public.scan_business_deadlines(:'org1');
select public.scan_business_deadlines(:'org1');
do $$ begin assert (select count(*) from public.alerts where source_key like 'quality:%')=1, 'Duplicate alerts'; end $$;

-- Suspension must revoke RLS access immediately, without deleting membership.
reset session authorization;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',false);
set session authorization authenticated;
select public.set_account_suspension('10000000-0000-0000-0000-000000000002',true,'Security review');
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000002',false);
do $$ begin assert (select count(*) from public.contacts)=0, 'Suspended owner retained organization access'; end $$;
select test.expect_error(format('insert into public.rooms(organization_id,name) values(%L,%L)',current_setting('test.org1'),'Suspended write'),'row-level security');
reset session authorization;
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',false);
set session authorization authenticated;
select public.set_account_suspension('10000000-0000-0000-0000-000000000002',false,'Review complete');

-- Learners must not read or mutate the new administrator modules.
select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000003',false);
do $$ begin assert (select count(*) from public.rooms)=0, 'Learner read admin rooms'; end $$;
do $$ begin assert (select count(*) from public.account_requests)=1, 'Learner read another account request'; end $$;
select test.expect_error('select public.approve_account_request(''10000000-0000-0000-0000-000000000003'')','administrateur de plateforme');
select test.expect_error('update public.profiles set is_platform_admin=true where id=''10000000-0000-0000-0000-000000000003''','permission denied');
update public.organization_members set role='owner' where user_id='10000000-0000-0000-0000-000000000003';
do $$ begin assert (select role::text='learner' from public.organization_members where user_id='10000000-0000-0000-0000-000000000003'), 'Learner escalated their own role'; end $$;
select test.expect_error(format('insert into public.rooms(organization_id,name) values(%L,%L)',current_setting('test.org1'),'Forbidden learner'),'row-level security');
reset session authorization;
select 'Database business and RLS checks passed' as result;
