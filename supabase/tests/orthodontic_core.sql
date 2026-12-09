-- Run as postgres against a migrated disposable LOCAL database. All fixtures roll back.
\set ON_ERROR_STOP on
begin;

insert into auth.users(id,email) values
  ('c0000000-0000-4000-8000-000000000001','ortho-doctor@example.invalid'),
  ('c0000000-0000-4000-8000-000000000002','ortho-staff@example.invalid');
insert into public.clinics(id,name) values ('c0000000-0000-4000-8000-000000000010','Synthetic ortho clinic');
insert into public.profiles(id,clinic_id,full_name,role) values
  ('c0000000-0000-4000-8000-000000000001','c0000000-0000-4000-8000-000000000010','Synthetic doctor','doctor'),
  ('c0000000-0000-4000-8000-000000000002','c0000000-0000-4000-8000-000000000010','Synthetic staff','staff');
insert into public.schedule_templates(id,clinic_id) values ('c0000000-0000-4000-8000-000000000020','c0000000-0000-4000-8000-000000000010');
insert into public.schedule_template_items(id,template_id,code,name,kind,anchor,offset_start_days,offset_end_days,is_critical)
values ('c0000000-0000-4000-8000-000000000021','c0000000-0000-4000-8000-000000000020','progress_records','Progress records','records','start',300,390,false);

select set_config('request.jwt.claim.sub','c0000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;

-- Siblings on one guardian phone stay two people; the same person registered twice is one.
do $$
declare p1 uuid; p2 uuid; p3 uuid; p4 uuid;
begin
  p1 := public.create_patient_with_case(
    jsonb_build_object('name','Synthetic Child One','date_of_birth','2015-01-01','phone','9000000001','guardian_name','Synthetic Parent','guardian_phone','9000000002'),
    jsonb_build_object('appliance_type','metal_braces'), '[]'::jsonb);
  p2 := public.create_patient_with_case(
    jsonb_build_object('name','Synthetic Child Two','date_of_birth','2016-03-03','guardian_name','Synthetic Parent','guardian_phone','9000000002'),
    jsonb_build_object('appliance_type','metal_braces'), '[]'::jsonb);
  if (select person_id from public.patients where id = p1) = (select person_id from public.patients where id = p2) then
    raise exception 'siblings on one guardian phone shared a person_id';
  end if;
  p3 := public.create_patient_with_case(
    jsonb_build_object('name','Synthetic Adult','date_of_birth','2000-01-01','phone','9000000010'),
    jsonb_build_object('appliance_type','clear_aligners'), '[]'::jsonb);
  p4 := public.create_patient_with_case(
    jsonb_build_object('name',' synthetic adult ','date_of_birth','2000-01-01','phone','+91 90000 00010'),
    jsonb_build_object('appliance_type','clear_aligners'), '[]'::jsonb);
  if (select person_id from public.patients where id = p3) is distinct from (select person_id from public.patients where id = p4) then
    raise exception 'same name, dob and contact number got two person_ids';
  end if;
end $$;

-- Minors are matched on the guardian phone, adults (including exactly 18 today) on their own phone.
do $$
declare a uuid; b uuid; c uuid; d uuid;
begin
  a := public.create_patient_with_case(
    jsonb_build_object('name','Synthetic Twice Minor','date_of_birth','2014-02-02','phone','9000000041','guardian_name','Synthetic Parent','guardian_phone','9000000040'),
    jsonb_build_object('appliance_type','metal_braces'), '[]'::jsonb);
  b := public.create_patient_with_case(
    jsonb_build_object('name','Synthetic Twice Minor','date_of_birth','2014-02-02','phone','9000000042','guardian_name','Synthetic Parent','guardian_phone','9000000040'),
    jsonb_build_object('appliance_type','metal_braces'), '[]'::jsonb);
  if (select person_id from public.patients where id = a) is distinct from (select person_id from public.patients where id = b) then
    raise exception 'minor with the same guardian phone got two person_ids';
  end if;
  c := public.create_patient_with_case(
    jsonb_build_object('name','Synthetic Exactly Eighteen','date_of_birth',(private.today_ist() - interval '18 years')::date::text,'phone','9000000050','guardian_name','Synthetic Parent','guardian_phone','9000000051'),
    jsonb_build_object('appliance_type','metal_braces'), '[]'::jsonb);
  d := public.create_patient_with_case(
    jsonb_build_object('name','Synthetic Exactly Eighteen','date_of_birth',(private.today_ist() - interval '18 years')::date::text,'phone','9000000050','guardian_name','Synthetic Parent','guardian_phone','9000000052'),
    jsonb_build_object('appliance_type','metal_braces'), '[]'::jsonb);
  if (select person_id from public.patients where id = c) is distinct from (select person_id from public.patients where id = d) then
    raise exception 'an 18-year-old was not matched on their own phone';
  end if;
end $$;

-- A minor needs a guardian name and phone.
do $$
begin
  begin
    perform public.create_patient_with_case(
      jsonb_build_object('name','Synthetic No Guardian','date_of_birth','2015-01-01','guardian_name','Synthetic Parent'),
      jsonb_build_object('appliance_type','metal_braces'), '[]'::jsonb);
    raise exception 'accepted a minor without a guardian phone';
  exception when others then
    if sqlerrm <> 'guardian_required' then raise; end if;
  end;
  if exists (select 1 from public.patients where name = 'Synthetic No Guardian') then
    raise exception 'rejected registration left a patient behind';
  end if;
end $$;

-- One open case per patient; closing it allows the next.
do $$
declare pid uuid; cid uuid; stamp timestamptz;
begin
  select id into pid from public.patients where name = 'Synthetic Child One';
  begin
    perform public.open_case(pid, jsonb_build_object('appliance_type','ceramic_braces'), '[]'::jsonb);
    raise exception 'accepted a second open case';
  exception when unique_violation then null;
  end;
  select id, updated_at into cid, stamp from public.cases where patient_id = pid;
  insert into public.care_events(patient_id, case_id, name, kind, due_from, due_to)
  values (pid, cid, 'Synthetic open event', 'records', private.today_ist() + 10, private.today_ist() + 20);
  select updated_at into stamp from public.cases where id = cid;
  perform public.save_case(cid, stamp, jsonb_build_object('phase','completed'), '[]'::jsonb);
  if not exists (select 1 from public.cases where id = cid and phase = 'completed' and closed_date = private.today_ist()) then
    raise exception 'save_case did not close the case with a closed_date';
  end if;
  if not exists (select 1 from public.care_events where case_id = cid and name = 'Synthetic open event' and skipped_reason = 'case_closed') then
    raise exception 'closing the case did not skip its open events';
  end if;
  begin
    perform public.record_visit(jsonb_build_object('case_id',cid,'visit_type','adjustment','next_visit_date',(private.today_ist()+30)::text), '[]'::jsonb);
    raise exception 'accepted a visit on a closed case';
  exception when others then
    if sqlerrm <> 'case_closed' then raise; end if;
  end;
  perform public.open_case(pid, jsonb_build_object('appliance_type','ceramic_braces'), '[]'::jsonb);
  if (select count(*) from public.cases where patient_id = pid) <> 2 then raise exception 'second case missing'; end if;
  -- A stale updated_at is refused.
  begin
    perform public.save_case(cid, stamp - interval '1 second', '{}'::jsonb, '[]'::jsonb);
    raise exception 'accepted a stale save';
  exception when others then
    if sqlerrm <> 'stale_case' then raise; end if;
  end;
end $$;

-- A start visit activates the case and sets start_date; a replay with the same key changes nothing.
do $$
declare
  pid uuid; cid uuid; v1 uuid; v2 uuid;
  t date := private.today_ist();
  payload jsonb; events jsonb;
begin
  pid := public.create_patient_with_case(
    jsonb_build_object('name','Synthetic Start Patient','date_of_birth','2000-01-01','phone','9000000020'),
    jsonb_build_object('appliance_type','metal_braces','phase','awaiting_start'), '[]'::jsonb);
  select id into cid from public.cases where patient_id = pid;
  payload := jsonb_build_object('case_id',cid,'visit_type','start','next_visit_date',(t+42)::text,
    'client_request_id','c0000000-0000-4000-8000-0000000000f1');
  events := jsonb_build_array(jsonb_build_object('template_item_id','c0000000-0000-4000-8000-000000000021',
    'name','Progress records','kind','records','due_from',(t+300)::text,'due_to',(t+390)::text));
  v1 := public.record_visit(payload, events);
  if not exists (select 1 from public.cases where id = cid and phase = 'active' and start_date = t) then
    raise exception 'start visit did not activate the case';
  end if;
  v2 := public.record_visit(payload, events);
  if v1 is distinct from v2 then raise exception 'replay returned a different visit id'; end if;
  if (select count(*) from public.visits where case_id = cid) <> 1 then raise exception 'replay created a second visit'; end if;
  if (select count(*) from public.care_events where case_id = cid) <> 1 then raise exception 'replay duplicated care events'; end if;

  -- An active case needs a next visit date.
  begin
    perform public.record_visit(jsonb_build_object('case_id',cid,'visit_type','adjustment'), '[]'::jsonb);
    raise exception 'accepted an adjustment without a next visit';
  exception when others then
    if sqlerrm <> 'next_visit_required' then raise; end if;
  end;
  if (select count(*) from public.visits where case_id = cid) <> 1 then raise exception 'rejected visit was stored'; end if;
end $$;

-- Follow-up risk.
do $$
declare
  pid uuid; cid uuid; stamp timestamptz;
  t date := private.today_ist();
begin
  pid := public.create_patient_with_case(
    jsonb_build_object('name','Synthetic Risk Patient','date_of_birth','2000-01-01','phone','9000000030'),
    jsonb_build_object('appliance_type','metal_braces','phase','active','start_date',(t-100)::text), '[]'::jsonb);
  select id, updated_at into cid, stamp from public.cases where patient_id = pid;
  if (select risk from public.patient_followup_risk where patient_id = pid) <> 'at_risk' then
    raise exception 'active case with no visits is not at_risk';
  end if;
  perform public.record_visit(
    jsonb_build_object('case_id',cid,'visit_type','adjustment','visit_date',(t-60)::text,'next_visit_date',(t-31)::text), '[]'::jsonb);
  if (select risk from public.patient_followup_risk where patient_id = pid) <> 'lost' then
    raise exception 'next visit 31 days ago is not lost';
  end if;
  perform public.save_case(cid, stamp, jsonb_build_object('phase','completed'), '[]'::jsonb);
  if (select risk from public.patient_followup_risk where patient_id = pid) <> 'on_track' then
    raise exception 'completed case is not on_track';
  end if;
end $$;

-- Staff cannot delete; a doctor can.
insert into public.consents(patient_id,purpose,given_by,given_on)
select id,'treatment','guardian',private.today_ist() from public.patients where name = 'Synthetic Child Two';

select set_config('request.jwt.claim.sub','c0000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"c0000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$
declare n int;
begin
  delete from public.visits;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'staff deleted a visit'; end if;
  delete from public.cases;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'staff deleted a case'; end if;
  delete from public.consents;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'staff deleted a consent'; end if;
  update public.consents set given_by_name = 'changed';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'a consent was updated'; end if;
end $$;

select set_config('request.jwt.claim.sub','c0000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$
declare n int;
begin
  delete from public.consents;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'doctor could not delete a consent'; end if;
  delete from public.visits where case_id = (select c.id from public.cases c join public.patients p on p.id = c.patient_id where p.name = 'Synthetic Start Patient');
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'doctor could not delete a visit'; end if;
  delete from public.cases where id = (select c.id from public.cases c join public.patients p on p.id = c.patient_id where p.name = 'Synthetic Start Patient');
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'doctor could not delete a case'; end if;
end $$;
reset role;

-- A visit whose case belongs to another patient fails the composite foreign key.
do $$
declare case_of_one uuid; two uuid;
begin
  select c.id into case_of_one from public.cases c join public.patients p on p.id = c.patient_id where p.name = 'Synthetic Child One' limit 1;
  select id into two from public.patients where name = 'Synthetic Child Two';
  begin
    insert into public.visits(patient_id, case_id, visit_type) values (two, case_of_one, 'adjustment');
    raise exception 'accepted a visit for another patient''s case';
  exception when foreign_key_violation then null;
  end;
end $$;

rollback;
