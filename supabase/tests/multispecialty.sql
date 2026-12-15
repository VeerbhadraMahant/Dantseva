-- Run as postgres against a migrated disposable LOCAL database. All fixtures roll back.
\set ON_ERROR_STOP on
begin;

insert into auth.users(id, email) values
  ('e0000000-0000-4000-8000-000000000001', 'dental-doctor@example.invalid'),
  ('e0000000-0000-4000-8000-000000000002', 'dental-staff@example.invalid'),
  ('e0000000-0000-4000-8000-000000000003', 'other-doctor@example.invalid');
insert into public.clinics(id, name) values
  ('e0000000-0000-4000-8000-000000000010', 'Synthetic dental clinic'),
  ('e0000000-0000-4000-8000-000000000020', 'Other synthetic clinic');
insert into public.profiles(id, clinic_id, full_name, role) values
  ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000010', 'Doctor', 'doctor'),
  ('e0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000010', 'Staff', 'staff'),
  ('e0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000020', 'Other doctor', 'doctor');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'e0000000-0000-4000-8000-000000000001', true);
do $$
declare
  t date := private.today_ist();
  pid uuid; ortho uuid; first_case uuid; second_case uuid; stamp timestamptz;
  filling jsonb := '{"specialty":"general","treatment":"filling","teeth":[11,48,51,85],"phase":"active"}';
  events jsonb := jsonb_build_array(jsonb_build_object('name','Progress records','kind','records','due_from',t,'due_to',t+1));
begin
  pid := public.create_patient_with_case('{"name":"Synthetic Mixed"}', filling, events);
  select id, updated_at into strict first_case, stamp from public.cases
    where patient_id = pid and specialty = 'general' and treatment = 'filling'
      and appliance_type = 'none' and teeth = array[11,48,51,85];
  second_case := public.open_case(pid, filling, events);
  ortho := public.open_case(pid, '{"appliance_type":"metal_braces"}', events);
  if not exists (select 1 from public.cases where id = ortho and specialty = 'orthodontics'
      and treatment = 'orthodontic_care' and teeth = '{}') then
    raise exception 'legacy orthodontic defaults missing';
  end if;
  perform public.record_visit(jsonb_build_object('case_id',first_case,'visit_type','procedure','visit_date',t-40,
    'next_visit_date',t-31,'client_request_id','e0000000-0000-4000-8000-000000000030'),events);
  perform public.record_visit(jsonb_build_object('case_id',second_case,'visit_type','review','next_visit_date',t+5),events);
  if (select count(*) from public.case_followup_risk where patient_id = pid) <> 3
      or not exists (select 1 from public.case_followup_risk where case_id = second_case and risk = 'on_track' and next_visit_date = t+5)
      or (select case_id from public.patient_followup_risk where patient_id = pid) is distinct from first_case
      or (select risk from public.patient_followup_risk where patient_id = pid) is distinct from 'lost' then
    raise exception 'treatment-specific risk or patient summary incorrect';
  end if;
  begin
    perform public.record_visit(jsonb_build_object('case_id',second_case,'visit_type','review','next_visit_date',t+8,
      'client_request_id','e0000000-0000-4000-8000-000000000030'),events);
    raise exception 'replayed an offline visit against a different treatment';
  exception when raise_exception then
    if sqlerrm <> 'visit_case_mismatch' then raise; end if;
  end;
  begin
    perform public.open_case(pid, filling || '{"teeth":[56]}'::jsonb, '[]');
    raise exception 'accepted invalid primary tooth';
  exception when check_violation then null;
  end;
  begin
    perform public.open_case(pid, filling || '{"treatment":"crown"}'::jsonb, '[]');
    raise exception 'accepted mismatched specialty';
  exception when check_violation then null;
  end;
  begin
    perform public.record_visit(jsonb_build_object('case_id',first_case,'visit_type','debond'), '[]');
    raise exception 'accepted an orthodontic visit for a filling';
  exception when check_violation then null;
  end;
  update public.clinics set disabled_treatments = array['filling'] where id = private.current_clinic_id();
  begin
    perform public.open_case(pid, filling, '[]');
    raise exception 'opened a disabled treatment';
  exception when raise_exception then
    if sqlerrm <> 'treatment_disabled' then raise; end if;
  end;
  perform public.save_case(first_case, stamp, '{"teeth":[11,52],"phase":"completed"}', events);
  if not exists (select 1 from public.cases where id = first_case and teeth = array[11,52] and phase = 'completed')
     or (select case_id from public.patient_followup_risk where patient_id = pid) is distinct from second_case
     or (select case_id from public.care_events where patient_id = pid) is distinct from ortho then
    raise exception 'editing existing care changed another case or generated unrelated events';
  end if;
end $$;

select set_config('request.jwt.claim.sub', 'e0000000-0000-4000-8000-000000000002', true);
do $$
begin
  update public.clinics set disabled_treatments = '{}' where id = private.current_clinic_id();
  if found then raise exception 'staff changed clinic availability'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'e0000000-0000-4000-8000-000000000003', true);
do $$
begin
  if exists (select 1 from public.case_followup_risk) or exists (select 1 from public.patient_followup_risk)
      or exists (select 1 from public.latest_visits) then
    raise exception 'other clinic could read case data';
  end if;
end $$;
rollback;
