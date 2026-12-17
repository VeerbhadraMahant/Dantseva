-- Keep all existing case IDs, visit relationships and clinical history.
alter table public.clinics
  add column disabled_treatments text[] not null default '{}';
-- The existing clinics_update policy restricts writes to the clinic's doctors.
grant update (disabled_treatments) on public.clinics to authenticated;

alter table public.cases
  add column specialty text not null default 'orthodontics',
  add column treatment text not null default 'orthodontic_care',
  add column teeth integer[] not null default '{}',
  add constraint cases_specialty_check check (
    specialty = 'orthodontics' or (appliance_type = 'none' and phase <> 'retention')
  ),
  -- Maintain the same pairs as CATALOG in lib/dental.ts.
  add constraint cases_treatment_check check (
    case specialty
      when 'general' then treatment in ('checkup', 'filling', 'cleaning', 'extraction')
      when 'orthodontics' then treatment in ('orthodontic_care')
      when 'prosthodontics' then treatment in ('crown', 'bridge', 'denture', 'veneer')
      when 'pedodontics' then treatment in ('pediatric_restoration', 'pulpotomy', 'pulpectomy', 'space_maintainer')
      when 'endodontics' then treatment in ('root_canal', 'retreatment', 'apicoectomy')
      when 'periodontics' then treatment in ('scaling', 'root_planing', 'gum_surgery')
      when 'oral_surgery' then treatment in ('surgical_extraction', 'impaction', 'biopsy')
      when 'implantology' then treatment in ('implant_placement', 'implant_restoration', 'implant_review')
      when 'conservative' then treatment in ('composite', 'inlay', 'onlay')
      when 'oral_medicine' then treatment in ('diagnosis', 'oral_lesion', 'radiograph')
      when 'cosmetic' then treatment in ('whitening', 'bonding', 'smile_design')
      when 'preventive' then treatment in ('fluoride', 'sealant')
      else false
    end
  );
drop index public.cases_one_open_per_patient;

-- Runs after a_set_clinic_id. Disabling a treatment leaves existing care editable.
create function private.guard_dental_case() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if exists (select 1 from public.clinics c where c.id = new.clinic_id and new.treatment = any(c.disabled_treatments)) then
      raise exception 'treatment_disabled';
    end if;
  elsif new.specialty is distinct from old.specialty or new.treatment is distinct from old.treatment then
    raise exception 'treatment_immutable';
  end if;

  if new.specialty <> 'orthodontics' then new.appliance_type := 'none'; end if;
  -- FDI permanent quadrants 1–4, positions 1–8. Primary quadrants 5–8, positions 1–5.
  if array_ndims(new.teeth) > 1 or cardinality(new.teeth) <> (
    select count(distinct n) from unnest(new.teeth) as n
    where (n / 10 between 1 and 4 and n % 10 between 1 and 8)
       or (n / 10 between 5 and 8 and n % 10 between 1 and 5)
  ) then
    raise exception 'invalid_teeth' using errcode = '23514';
  end if;
  return new;
end $$;
revoke execute on function private.guard_dental_case() from public, anon;
create trigger guard_dental_case before insert or update on public.cases
  for each row execute function private.guard_dental_case();

alter table public.visits
  drop constraint visits_visit_type_check,
  add constraint visits_visit_type_check check (visit_type in (
    'consultation', 'records', 'start', 'adjustment', 'aligner_check', 'emergency',
    'debond', 'retainer_check', 'procedure', 'review'
  ));

create function private.guard_dental_visit() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  specialty_name text;
begin
  select c.specialty into specialty_name from public.cases c
    where c.id = new.case_id and c.patient_id = new.patient_id and c.clinic_id = new.clinic_id;
  if (specialty_name = 'orthodontics' and new.visit_type in ('procedure', 'review'))
    or (specialty_name <> 'orthodontics' and (
      new.visit_type not in ('consultation', 'start', 'procedure', 'review', 'emergency')
      or new.upper_wire is not null or new.lower_wire is not null or new.elastics is not null
      or cardinality(new.brackets_rebonded) > 0 or new.aligner_tray is not null or new.trays_given_through is not null
    )) then
    raise exception 'invalid_visit_type' using errcode = '23514';
  end if;
  return new;
end $$;
revoke execute on function private.guard_dental_visit() from public, anon;
create trigger guard_dental_visit before insert or update on public.visits
  for each row execute function private.guard_dental_visit();

-- Both create_patient_with_case and open_case call this helper.
create or replace function private.insert_case(p_patient_id uuid, p_case jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.cases (
    patient_id, specialty, treatment, teeth, phase, angle_class, overjet_mm, overbite_mm, problems, problem_notes, appliance_type,
    aligner_brand, aligner_total_trays, tray_change_days, extractions, estimated_months, plan_notes,
    consultation_date, start_date, debond_date, closed_date, recall_weeks, retainer_upper, retainer_lower,
    retention_instructions, discontinued_reason, created_by
  ) values (
    p_patient_id,
    coalesce(p_case->>'specialty', 'orthodontics'),
    coalesce(p_case->>'treatment', 'orthodontic_care'),
    array(select jsonb_array_elements_text(p_case->'teeth')::integer),
    coalesce(nullif(p_case->>'phase', ''), 'consultation'),
    nullif(p_case->>'angle_class', ''),
    nullif(p_case->>'overjet_mm', '')::numeric,
    nullif(p_case->>'overbite_mm', '')::numeric,
    private.jsonb_text_array(p_case->'problems'),
    nullif(p_case->>'problem_notes', ''),
    p_case->>'appliance_type',
    nullif(p_case->>'aligner_brand', ''),
    nullif(p_case->>'aligner_total_trays', '')::int,
    coalesce(nullif(p_case->>'tray_change_days', '')::int, 14),
    private.jsonb_text_array(p_case->'extractions'),
    nullif(p_case->>'estimated_months', '')::int,
    nullif(p_case->>'plan_notes', ''),
    nullif(p_case->>'consultation_date', '')::date,
    nullif(p_case->>'start_date', '')::date,
    nullif(p_case->>'debond_date', '')::date,
    nullif(p_case->>'closed_date', '')::date,
    coalesce(nullif(p_case->>'recall_weeks', '')::int, 6),
    nullif(p_case->>'retainer_upper', ''),
    nullif(p_case->>'retainer_lower', ''),
    nullif(p_case->>'retention_instructions', ''),
    nullif(p_case->>'discontinued_reason', ''),
    (select auth.uid())
  )
  returning id into v_id;
  return v_id;
end;
$$;

-- The current schedule template only applies to orthodontics.
create or replace function private.insert_care_events(p_case_id uuid, p_patient_id uuid, p_events jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.care_events (patient_id, case_id, template_item_id, name, kind, due_from, due_to, skipped_reason)
  select p_patient_id, p_case_id, e.template_item_id, e.name, e.kind, e.due_from, e.due_to, e.skipped_reason
  from jsonb_to_recordset(
    case when jsonb_typeof(p_events) = 'array' then p_events else '[]'::jsonb end
  ) as e(template_item_id uuid, name text, kind text, due_from date, due_to date, skipped_reason text)
  where exists (
    select 1 from public.cases c
    where c.id = p_case_id and c.patient_id = p_patient_id and c.specialty = 'orthodontics'
  )
  on conflict (case_id, template_item_id) where template_item_id is not null do nothing;
$$;

create or replace function public.save_case(p_case_id uuid, p_expected_updated_at timestamptz, p_changes jsonb, p_care_events jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  o public.cases%rowtype;
  v jsonb;
  v_phase text;
  v_closed boolean;
begin
  select * into o from public.cases where id = p_case_id for update;
  if not found then raise exception 'case_not_found'; end if;
  if o.updated_at is distinct from p_expected_updated_at then
    raise exception 'stale_case' using errcode = 'P0001';
  end if;

  v := to_jsonb(o) || coalesce(p_changes, '{}'::jsonb);
  v_phase := v->>'phase';
  v_closed := v_phase in ('completed', 'discontinued');

  update public.cases set
    specialty = v->>'specialty',
    treatment = v->>'treatment',
    teeth = array(select jsonb_array_elements_text(v->'teeth')::integer),
    phase = v_phase,
    angle_class = nullif(v->>'angle_class', ''),
    overjet_mm = nullif(v->>'overjet_mm', '')::numeric,
    overbite_mm = nullif(v->>'overbite_mm', '')::numeric,
    problems = private.jsonb_text_array(v->'problems'),
    problem_notes = nullif(v->>'problem_notes', ''),
    appliance_type = v->>'appliance_type',
    aligner_brand = nullif(v->>'aligner_brand', ''),
    aligner_total_trays = nullif(v->>'aligner_total_trays', '')::int,
    tray_change_days = coalesce(nullif(v->>'tray_change_days', '')::int, o.tray_change_days),
    extractions = private.jsonb_text_array(v->'extractions'),
    estimated_months = nullif(v->>'estimated_months', '')::int,
    plan_notes = nullif(v->>'plan_notes', ''),
    consultation_date = nullif(v->>'consultation_date', '')::date,
    start_date = nullif(v->>'start_date', '')::date,
    debond_date = nullif(v->>'debond_date', '')::date,
    closed_date = case when v_closed then coalesce(nullif(v->>'closed_date', '')::date, private.today_ist()) else null end,
    recall_weeks = coalesce(nullif(v->>'recall_weeks', '')::int, o.recall_weeks),
    retainer_upper = nullif(v->>'retainer_upper', ''),
    retainer_lower = nullif(v->>'retainer_lower', ''),
    retention_instructions = nullif(v->>'retention_instructions', ''),
    discontinued_reason = case when v_phase = 'discontinued' then nullif(v->>'discontinued_reason', '') else null end
  where id = p_case_id;

  perform private.insert_care_events(p_case_id, o.patient_id, p_care_events);

  if v_closed then
    update public.care_events
    set skipped_reason = 'case_closed'
    where case_id = p_case_id and completed_at is null and skipped_reason is null;
  end if;
end;
$$;

-- Offline retries must not return a visit belonging to another treatment.
create or replace function public.record_visit(p_visit jsonb, p_care_events jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_request uuid := nullif(p_visit->>'client_request_id', '')::uuid;
  v_case public.cases%rowtype;
  v_id uuid;
  v_type text := p_visit->>'visit_type';
  v_date date := coalesce(nullif(p_visit->>'visit_date', '')::date, private.today_ist());
  v_next date := nullif(p_visit->>'next_visit_date', '')::date;
  v_phase text;
begin
  if v_request is not null then
    select id into v_id from public.visits where case_id = (p_visit->>'case_id')::uuid and client_request_id = v_request;
    if found then return v_id; end if;
  end if;

  select * into v_case from public.cases where id = (p_visit->>'case_id')::uuid for update;
  if not found then raise exception 'case_not_found'; end if;

  -- A concurrent replay may have committed while this call waited for the case lock.
  if v_request is not null then
    select id into v_id from public.visits where case_id = (p_visit->>'case_id')::uuid and client_request_id = v_request;
    if found then return v_id; end if;
  end if;

  if v_case.phase in ('completed', 'discontinued') then
    raise exception 'case_closed' using errcode = 'P0001';
  end if;

  v_phase := case
    when v_type = 'start' and v_case.phase in ('consultation', 'records', 'awaiting_start') then 'active'
    when v_type = 'debond' and v_case.phase = 'active' then 'retention'
    when v_type = 'records' and v_case.phase = 'consultation' then 'records'
    else v_case.phase
  end;

  if v_phase in ('records', 'awaiting_start', 'active') and v_next is null then
    raise exception 'next_visit_required';
  end if;

  if v_phase <> v_case.phase then
    update public.cases set
      phase = v_phase,
      start_date = case when v_type = 'start' then coalesce(start_date, v_date) else start_date end,
      debond_date = case when v_type = 'debond' then v_date else debond_date end
    where id = v_case.id;
  end if;

  insert into public.visits (
    patient_id, case_id, visit_date, visit_type, upper_wire, lower_wire, elastics, brackets_rebonded,
    aligner_tray, trays_given_through, oral_hygiene, compliance, notes, next_visit_date,
    client_request_id, created_by
  ) values (
    v_case.patient_id,
    v_case.id,
    v_date,
    v_type,
    nullif(p_visit->>'upper_wire', ''),
    nullif(p_visit->>'lower_wire', ''),
    nullif(p_visit->>'elastics', ''),
    private.jsonb_text_array(p_visit->'brackets_rebonded'),
    nullif(p_visit->>'aligner_tray', '')::int,
    nullif(p_visit->>'trays_given_through', '')::int,
    nullif(p_visit->>'oral_hygiene', ''),
    nullif(p_visit->>'compliance', ''),
    nullif(p_visit->>'notes', ''),
    v_next,
    v_request,
    (select auth.uid())
  )
  on conflict (client_request_id) where client_request_id is not null do nothing
  returning id into v_id;

  -- Same-case replays are handled under the row lock above. Any remaining
  -- conflicting key belongs to a different treatment. Roll back phase changes.
  if not found then raise exception 'visit_case_mismatch'; end if;
  perform private.insert_care_events(v_case.id, v_case.patient_id, p_care_events);
  return v_id;
end;
$$;

-- A deterministic final tie-breaker for multiple visits with identical timestamps.
create or replace view public.latest_visits
with (security_invoker = true) as
select distinct on (v.case_id)
  v.id,
  v.patient_id,
  v.case_id,
  v.clinic_id,
  v.visit_date,
  v.visit_type,
  v.upper_wire,
  v.lower_wire,
  v.elastics,
  v.brackets_rebonded,
  v.aligner_tray,
  v.trays_given_through,
  v.oral_hygiene,
  v.compliance,
  v.notes,
  v.next_visit_date,
  v.created_by,
  v.created_at
from public.visits v
order by v.case_id, v.visit_date desc, v.created_at desc, v.id desc;

-- One row per open treatment, or a single fallback row without a case. The
-- prefixed key supports keyset pagination across both types of rows.
create view public.case_followup_risk
with (security_invoker = true) as
select
  coalesce('c-' || oc.id::text, 'p-' || p.id::text) as row_id,
  p.id as patient_id,
  p.clinic_id,
  oc.id as case_id,
  oc.phase,
  p.status as patient_status,
  lv.next_visit_date,
  coalesce(rc.no_answer_streak, 0) as no_answer_streak,
  case
    when oc.id is null or p.status <> 'active' then 'on_track'
    when lv.next_visit_date is not null
      and private.today_ist() - lv.next_visit_date > c.risk_lost_days
      then 'lost'
    when oe.has_overdue_critical then 'at_risk'
    when lv.next_visit_date is not null
      and private.today_ist() - lv.next_visit_date > c.risk_at_risk_days
      then 'at_risk'
    when oc.phase in ('records', 'awaiting_start', 'active') and lv.next_visit_date is null then 'at_risk'
    when coalesce(rc.no_answer_streak, 0) >= 2 then 'at_risk'
    else 'on_track'
  end as risk
from public.patients p
join public.clinics c on c.id = p.clinic_id
left join public.cases oc on oc.patient_id = p.id and oc.clinic_id = p.clinic_id
  and oc.phase not in ('completed', 'discontinued')
left join public.latest_visits lv on lv.case_id = oc.id and lv.patient_id = p.id and lv.clinic_id = p.clinic_id
left join lateral (
  select exists (
    select 1
    from public.care_events ce
    join public.schedule_template_items sti on sti.id = ce.template_item_id
    where ce.case_id = oc.id and ce.patient_id = p.id and ce.clinic_id = p.clinic_id
      and sti.is_critical
      and ce.completed_at is null
      and ce.skipped_reason is null
      and private.today_ist() > ce.due_to
  ) as has_overdue_critical
) oe on true
left join lateral (
  select count(*) filter (where x.outcome in ('no_answer', 'wrong_number')) as no_answer_streak
  from (
    select cl.outcome
    from public.contact_log cl
    where cl.patient_id = p.id and cl.clinic_id = p.clinic_id and cl.outcome <> 'automated_reminder'
    order by cl.created_at desc, cl.id desc
    limit 2
  ) x
) rc on true;

revoke all on public.case_followup_risk from public, anon;
grant select on public.case_followup_risk to authenticated;

-- Patient summaries retain the visit date and phase of the highest-risk case.
create or replace view public.patient_followup_risk
with (security_invoker = true) as
select distinct on (patient_id)
  patient_id, clinic_id, case_id, phase, patient_status, next_visit_date, no_answer_streak, risk
from public.case_followup_risk
order by patient_id, case risk when 'lost' then 0 when 'at_risk' then 1 else 2 end,
  next_visit_date nulls last, case_id;
