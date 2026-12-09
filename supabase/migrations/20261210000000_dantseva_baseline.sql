-- Dantseva baseline: clinics, staff, patients, orthodontic cases and visits,
-- anchored schedule, documents (capture + OCR), consents, contact log.
-- Every table is clinic-scoped; RLS is enabled and forced.

create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- Clinic "today" is the Asia/Kolkata date, not the UTC server date.
create function private.today_ist()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

-- =========================================================================
-- Tables
-- =========================================================================

create table public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  phone text,
  message_templates jsonb not null default '{}'::jsonb,
  risk_at_risk_days int not null default 7,
  risk_lost_days int not null default 30,
  waiting_start_days int not null default 30 check (waiting_start_days between 1 and 365),
  wire_options text[] not null default array[
    '0.012 NiTi', '0.014 NiTi', '0.016 NiTi', '0.018 NiTi', '16x22 NiTi', '17x25 NiTi', '19x25 NiTi',
    '16x22 SS', '17x25 SS', '19x25 SS', '17x25 TMA'
  ],
  appliance_options text[] not null default array[
    'metal_braces', 'ceramic_braces', 'self_ligating', 'lingual', 'clear_aligners', 'functional_removable', 'expander'
  ],
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('doctor', 'staff')),
  degree text,
  years_of_experience integer,
  created_at timestamptz not null default now(),
  constraint profiles_years_of_experience_nonnegative check (years_of_experience >= 0)
);
create index profiles_clinic_id_idx on public.profiles (clinic_id);

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  clinic_patient_no text,
  name text not null,
  phone text,
  alt_phone text,
  address text,
  date_of_birth date,
  sex text check (sex in ('male', 'female', 'other')),
  guardian_name text,
  guardian_relation text,
  guardian_phone text,
  referred_by text,
  status text not null default 'active' check (status in ('active', 'transferred', 'closed')),
  person_id uuid not null default gen_random_uuid(),
  -- Last 10 digits, so "98765 43210" and "+91-98765-43210" compare equal.
  phone_digits text generated always as (right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10)) stored,
  guardian_phone_digits text generated always as (right(regexp_replace(coalesce(guardian_phone, ''), '\D', '', 'g'), 10)) stored,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index patients_clinic_id_idx on public.patients (clinic_id);
create index patients_clinic_status_idx on public.patients (clinic_id, status);
create index patients_name_trgm_idx on public.patients using gin (name extensions.gin_trgm_ops);
create index patients_clinic_name_idx on public.patients (clinic_id, lower(btrim(name)));
create index patients_phone_trgm_idx on public.patients using gin (phone extensions.gin_trgm_ops);
create index patients_phone_digits_idx on public.patients (phone_digits);
create index patients_guardian_phone_digits_idx on public.patients (guardian_phone_digits);
create index patients_person_idx on public.patients (clinic_id, person_id);
-- One card number per clinic, case-insensitive (QR card lookup).
create unique index patients_clinic_card_no_uniq
  on public.patients (clinic_id, lower(clinic_patient_no))
  where clinic_patient_no is not null;

create table public.cases (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  phase text not null default 'consultation'
    check (phase in ('consultation', 'records', 'awaiting_start', 'active', 'retention', 'completed', 'discontinued')),
  angle_class text check (angle_class in ('I', 'II_1', 'II_2', 'III')),
  overjet_mm numeric(4,1),
  overbite_mm numeric(4,1),
  problems text[] not null default '{}',
  problem_notes text,
  appliance_type text not null check (btrim(appliance_type) <> ''),
  aligner_brand text,
  aligner_total_trays int check (aligner_total_trays > 0),
  tray_change_days int not null default 14 check (tray_change_days between 1 and 60),
  extractions text[] not null default '{}',
  estimated_months int check (estimated_months between 1 and 120),
  plan_notes text,
  consultation_date date,
  start_date date,
  debond_date date,
  closed_date date,
  recall_weeks int not null default 6 check (recall_weeks between 1 and 26),
  retainer_upper text check (retainer_upper in ('fixed', 'clear', 'hawley', 'none')),
  retainer_lower text check (retainer_lower in ('fixed', 'clear', 'hawley', 'none')),
  retention_instructions text,
  discontinued_reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, patient_id),
  check (phase not in ('completed', 'discontinued') or closed_date is not null),
  check (phase <> 'discontinued' or discontinued_reason is not null)
);
create index cases_clinic_phase_idx on public.cases (clinic_id, phase);
create index cases_patient_id_idx on public.cases (patient_id);
create unique index cases_one_open_per_patient on public.cases (patient_id)
  where phase not in ('completed', 'discontinued');

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  case_id uuid not null,
  visit_date date not null default private.today_ist(),
  visit_type text not null
    check (visit_type in ('consultation', 'records', 'start', 'adjustment', 'aligner_check', 'emergency', 'debond', 'retainer_check')),
  upper_wire text,
  lower_wire text,
  elastics text,
  brackets_rebonded text[] not null default '{}',
  aligner_tray int,
  trays_given_through int,
  oral_hygiene text check (oral_hygiene in ('good', 'fair', 'poor')),
  compliance text check (compliance in ('good', 'fair', 'poor')),
  notes text,
  next_visit_date date,
  client_request_id uuid,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (case_id, patient_id) references public.cases (id, patient_id) on delete cascade
);
create index visits_patient_id_idx on public.visits (patient_id);
create index visits_clinic_next_visit_idx on public.visits (clinic_id, next_visit_date);
create index visits_case_latest_idx on public.visits (case_id, visit_date desc, created_at desc);
-- Offline replays carry a client-generated key; rows without one are unaffected.
create unique index visits_client_request_id_uidx on public.visits (client_request_id)
  where client_request_id is not null;

create table public.schedule_templates (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  name text not null default 'Orthodontic schedule',
  is_default boolean not null default true,
  created_at timestamptz not null default now()
);
create index schedule_templates_clinic_id_idx on public.schedule_templates (clinic_id);

create table public.schedule_template_items (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.schedule_templates (id) on delete cascade,
  code text not null,
  name text not null,
  kind text not null check (kind in ('visit', 'records')),
  anchor text not null check (anchor in ('start', 'debond')),
  offset_start_days int not null,
  offset_end_days int not null,
  is_critical boolean not null default false,
  sort_order int not null default 0,
  check (offset_end_days >= offset_start_days)
);
create index schedule_template_items_template_id_idx on public.schedule_template_items (template_id);

create table public.care_events (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  case_id uuid not null,
  template_item_id uuid references public.schedule_template_items (id) on delete set null,
  name text not null,
  kind text not null check (kind in ('visit', 'records')),
  due_from date not null,
  due_to date not null,
  completed_at timestamptz,
  skipped_reason text,
  document_id uuid,
  created_at timestamptz not null default now(),
  foreign key (case_id, patient_id) references public.cases (id, patient_id) on delete cascade
);
create index care_events_patient_id_idx on public.care_events (patient_id);
create index care_events_document_id_idx on public.care_events (document_id);
create index care_events_case_id_idx on public.care_events (case_id);
create index care_events_clinic_due_idx on public.care_events (clinic_id, due_to);
create index care_events_open_idx on public.care_events (clinic_id, due_to)
  where completed_at is null and skipped_reason is null;
create unique index care_events_case_template_uidx on public.care_events (case_id, template_item_id)
  where template_item_id is not null;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid references public.patients (id) on delete set null,
  doc_type text not null check (doc_type in ('report', 'scan', 'prescription', 'case_paper', 'register_page', 'other')),
  source text not null check (source in ('whatsapp', 'pdf', 'paper', 'camera')),
  doc_date date,
  storage_path text not null,
  ocr_text text,
  ocr_status text not null default 'pending' check (ocr_status in ('pending', 'done', 'failed', 'skipped')),
  ocr_pages jsonb,
  ocr_reviewed_at timestamptz,
  ocr_reviewed_by uuid references public.profiles (id) on delete set null,
  care_event_id uuid references public.care_events (id) on delete set null,
  search tsvector generated always as (
    to_tsvector('simple', coalesce(ocr_text, '') || ' ' || coalesce(doc_type, '') || ' ' || coalesce(source, ''))
  ) stored,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index documents_care_event_id_idx on public.documents (care_event_id);
create index documents_clinic_id_idx on public.documents (clinic_id);
create index documents_patient_id_idx on public.documents (patient_id);
create index documents_inbox_idx on public.documents (clinic_id) where patient_id is null;
create index documents_search_idx on public.documents using gin (search);
create unique index documents_storage_path_unique on public.documents (storage_path);

alter table public.care_events
  add constraint care_events_document_id_fkey
  foreign key (document_id) references public.documents (id) on delete set null;

-- Durable cleanup queue: written atomically with the row delete; the storage API removes the bytes.
create table public.document_cleanup (
  clinic_id uuid not null references public.clinics (id),
  storage_path text not null,
  created_at timestamptz not null default now(),
  primary key (clinic_id, storage_path),
  check (split_part(storage_path, '/', 1) = clinic_id::text)
);

create table public.contact_log (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  reason text,
  channel text not null check (channel in ('call', 'whatsapp')),
  outcome text not null
    check (outcome in ('reached', 'no_answer', 'wrong_number', 'will_visit', 'refused', 'automated_reminder')),
  notes text,
  follow_up_date date,
  client_request_id uuid,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index contact_log_patient_id_idx on public.contact_log (patient_id, created_at desc);
create index contact_log_clinic_followup_idx on public.contact_log (clinic_id, follow_up_date);
create unique index contact_log_client_request_id_uidx on public.contact_log (client_request_id)
  where client_request_id is not null;

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  purpose text not null check (purpose in ('treatment', 'records_photos', 'whatsapp')),
  given_by text not null check (given_by in ('patient', 'guardian')),
  given_by_name text,
  given_on date not null,
  document_id uuid references public.documents (id) on delete set null,
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index consents_patient_id_idx on public.consents (patient_id);
create index consents_document_id_idx on public.consents (document_id);
create index consents_clinic_id_idx on public.consents (clinic_id);

-- =========================================================================
-- Helper functions (private schema, not exposed through the API)
-- =========================================================================

create function private.current_clinic_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select clinic_id from public.profiles where id = (select auth.uid());
$$;

create function private.is_doctor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'doctor'
  );
$$;

-- Fill clinic_id from the patient so clients never pass it.
create function private.set_clinic_id_from_patient()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.clinic_id is null and new.patient_id is not null then
    select clinic_id into new.clinic_id from public.patients where id = new.patient_id;
  end if;
  return new;
end;
$$;

create function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- The number to call: minors (under 18 today) reach the guardian first, everyone else the patient first.
create function private.contact_digits(dob date, phone_digits text, guardian_digits text)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when dob is not null and extract(year from age(private.today_ist()::timestamp, dob::timestamp)) < 18
      then coalesce(nullif(guardian_digits, ''), nullif(phone_digits, ''))
    else coalesce(nullif(phone_digits, ''), nullif(guardian_digits, ''))
  end;
$$;

create function private.jsonb_text_array(j jsonb)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(j) = 'array' then array(select jsonb_array_elements_text(j)) else '{}'::text[] end;
$$;

-- Registration and edit both reject a minor without a guardian name and phone.
create function private.assert_guardian(p_dob date, p_guardian_name text, p_guardian_phone text)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if p_dob is not null and p_dob > private.today_ist() then
    raise exception 'dob_in_future';
  end if;
  if p_dob is not null and extract(year from age(private.today_ist()::timestamp, p_dob::timestamp)) < 18
     and (nullif(btrim(coalesce(p_guardian_name, '')), '') is null
          or nullif(btrim(coalesce(p_guardian_phone, '')), '') is null) then
    raise exception 'guardian_required';
  end if;
end;
$$;

-- Invoker helpers shared by the case functions: the caller's RLS applies.
create function private.insert_case(p_patient_id uuid, p_case jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.cases (
    patient_id, phase, angle_class, overjet_mm, overbite_mm, problems, problem_notes, appliance_type,
    aligner_brand, aligner_total_trays, tray_change_days, extractions, estimated_months, plan_notes,
    consultation_date, start_date, debond_date, closed_date, recall_weeks, retainer_upper, retainer_lower,
    retention_instructions, discontinued_reason, created_by
  ) values (
    p_patient_id,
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

-- p_events: [{template_item_id, name, kind, due_from, due_to, skipped_reason}]; clinic_id comes from the patient.
create function private.insert_care_events(p_case_id uuid, p_patient_id uuid, p_events jsonb)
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
  on conflict (case_id, template_item_id) where template_item_id is not null do nothing;
$$;

-- Profile identity and role cannot be changed through authenticated updates.
create function private.guard_profile_identity() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and (new.role is distinct from old.role or new.clinic_id is distinct from old.clinic_id or new.id is distinct from old.id) then
    raise exception 'Profile identity and role are immutable through authenticated updates';
  end if;
  return new;
end $$;

-- OCR is unverified until a doctor reviews it; edits invalidate the review.
create function private.guard_document_review() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.ocr_reviewed_at is not null or new.ocr_reviewed_by is not null then raise exception 'Review only after extraction'; end if;
  else
    if new.ocr_text is distinct from old.ocr_text or new.ocr_pages is distinct from old.ocr_pages then
      new.ocr_reviewed_at := null; new.ocr_reviewed_by := null;
    elsif new.ocr_reviewed_at is distinct from old.ocr_reviewed_at or new.ocr_reviewed_by is distinct from old.ocr_reviewed_by then
      if new.ocr_reviewed_at is not null and (not coalesce(private.is_doctor(),false) or new.ocr_reviewed_by is distinct from auth.uid()) then raise exception 'Doctor review required'; end if;
      if new.ocr_reviewed_at is not null then
        if new.ocr_pages is null or jsonb_typeof(new.ocr_pages->'pages') is distinct from 'array' or jsonb_typeof(new.ocr_pages->'failedPages') is distinct from 'array' then raise exception 'Page coverage required'; end if;
        if jsonb_array_length(new.ocr_pages->'pages') = 0 or jsonb_array_length(new.ocr_pages->'failedPages') <> 0 or (new.ocr_pages->>'totalPages')::int is distinct from jsonb_array_length(new.ocr_pages->'pages') or (new.ocr_pages->>'processedPages')::int is distinct from jsonb_array_length(new.ocr_pages->'pages') then raise exception 'Incomplete page coverage'; end if;
        if exists (select 1 from jsonb_array_elements(new.ocr_pages->'pages') with ordinality as e(p,n) where (p->>'page')::int is distinct from n::int or coalesce(p->>'status','') not in ('read','review') or nullif(trim(p->>'text'),'') is null) then raise exception 'Incomplete or invalid page extraction'; end if;
      end if;
    end if;
  end if;
  if split_part(new.storage_path,'/',1) is distinct from coalesce(new.clinic_id, (select p.clinic_id from public.patients p where p.id = new.patient_id))::text then raise exception 'Storage path does not belong to clinic'; end if;
  if new.care_event_id is not null and not exists (select 1 from public.care_events e where e.id = new.care_event_id and e.clinic_id = coalesce(new.clinic_id, (select p.clinic_id from public.patients p where p.id = new.patient_id)) and e.patient_id = new.patient_id) then raise exception 'Care event ownership mismatch'; end if;
  return new;
end $$;

-- A document keeps its storage object and, once linked, its patient.
create function private.guard_document_identity() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.clinic_id is distinct from old.clinic_id or new.storage_path is distinct from old.storage_path then
    raise exception 'Document storage identity is immutable' using errcode = '23514';
  end if;
  if old.patient_id is not null and new.patient_id is distinct from old.patient_id and (
    new.patient_id is not null or exists (select 1 from public.patients where id = old.patient_id)
  ) then
    raise exception 'Document patient link is immutable' using errcode = '23514';
  end if;
  if new.patient_id is distinct from old.patient_id or new.ocr_status is distinct from old.ocr_status then
    new.ocr_reviewed_at := null;
    new.ocr_reviewed_by := null;
  end if;
  if new.ocr_reviewed_by is null then
    new.ocr_reviewed_at := null;
  end if;
  if new.ocr_reviewed_at is not null and new.ocr_status <> 'done' then
    raise exception 'Completed extraction required for review' using errcode = '23514';
  end if;
  return new;
end $$;

create function private.guard_event_document() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.document_id is not null and not exists (select 1 from public.documents d where d.id = new.document_id and d.clinic_id = coalesce(new.clinic_id, (select p.clinic_id from public.patients p where p.id = new.patient_id)) and d.patient_id = new.patient_id) then raise exception 'Document ownership mismatch'; end if;
  return new;
end $$;

-- Direct authenticated row deletes must also enqueue storage cleanup, not just the RPC.
create function private.queue_document_delete() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    insert into public.document_cleanup(clinic_id,storage_path) values(old.clinic_id,old.storage_path) on conflict do nothing;
  end if;
  return old;
end $$;

grant execute on function private.today_ist() to authenticated, service_role;
grant execute on function private.current_clinic_id() to authenticated, service_role;
grant execute on function private.is_doctor() to authenticated, service_role;
grant execute on function private.contact_digits(date, text, text) to authenticated, service_role;
grant execute on function private.jsonb_text_array(jsonb) to authenticated, service_role;
grant execute on function private.assert_guardian(date, text, text) to authenticated, service_role;
grant execute on function private.insert_case(uuid, jsonb) to authenticated, service_role;
grant execute on function private.insert_care_events(uuid, uuid, jsonb) to authenticated, service_role;
revoke all on function private.set_clinic_id_from_patient() from public, anon;
revoke all on function private.set_updated_at() from public, anon;
revoke all on function private.guard_profile_identity() from public, anon;
revoke all on function private.guard_document_review() from public, anon;
revoke all on function private.guard_document_identity() from public, anon;
revoke all on function private.guard_event_document() from public, anon;
revoke all on function private.queue_document_delete() from public, anon;
revoke execute on function private.today_ist() from anon, public;
revoke execute on function private.current_clinic_id() from anon, public;
revoke execute on function private.is_doctor() from anon, public;
revoke execute on function private.contact_digits(date, text, text) from anon, public;
revoke execute on function private.jsonb_text_array(jsonb) from anon, public;
revoke execute on function private.assert_guardian(date, text, text) from anon, public;
revoke execute on function private.insert_case(uuid, jsonb) from anon, public;
revoke execute on function private.insert_care_events(uuid, uuid, jsonb) from anon, public;

-- =========================================================================
-- Triggers
-- =========================================================================

create trigger a_set_clinic_id before insert on public.cases
  for each row execute function private.set_clinic_id_from_patient();
create trigger a_set_clinic_id before insert on public.visits
  for each row execute function private.set_clinic_id_from_patient();
create trigger a_set_clinic_id before insert on public.care_events
  for each row execute function private.set_clinic_id_from_patient();
create trigger a_set_clinic_id before insert on public.contact_log
  for each row execute function private.set_clinic_id_from_patient();
create trigger a_set_clinic_id before insert on public.documents
  for each row execute function private.set_clinic_id_from_patient();
create trigger a_set_clinic_id before insert on public.consents
  for each row execute function private.set_clinic_id_from_patient();

create trigger set_updated_at before update on public.patients
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.cases
  for each row execute function private.set_updated_at();

create trigger guard_profile_identity before update on public.profiles
  for each row execute function private.guard_profile_identity();
-- Same-event triggers fire alphabetically: a_set_clinic_id runs before every guard_*; identity sorts before review, so invalidation precedes the review checks.
create trigger guard_document_identity before update on public.documents
  for each row execute function private.guard_document_identity();
create trigger guard_document_review before insert or update on public.documents
  for each row execute function private.guard_document_review();
create trigger guard_event_document before insert or update on public.care_events
  for each row execute function private.guard_event_document();
create trigger queue_document_delete before delete on public.documents
  for each row execute function private.queue_document_delete();

-- =========================================================================
-- Row Level Security
-- =========================================================================

alter table public.clinics enable row level security;
alter table public.clinics force row level security;
create policy clinics_select on public.clinics for select to authenticated
  using (id = (select private.current_clinic_id()));
create policy clinics_update on public.clinics for update to authenticated
  using (id = (select private.current_clinic_id()) and (select private.is_doctor()))
  with check (id = (select private.current_clinic_id()));

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
create policy profiles_select on public.profiles for select to authenticated
  using (clinic_id = (select private.current_clinic_id()));
create policy profiles_update on public.profiles for update to authenticated
  using (
    clinic_id = (select private.current_clinic_id())
    and (id = (select auth.uid()) or (select private.is_doctor()))
  )
  with check (
    clinic_id = (select private.current_clinic_id())
    and (id = (select auth.uid()) or (select private.is_doctor()))
  );
create policy profiles_delete_doctor on public.profiles for delete to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()) and id <> (select auth.uid()));
-- RLS cannot limit columns: the only user write is the settings profile form.
revoke update on public.profiles from authenticated;
grant update (full_name, degree, years_of_experience) on public.profiles to authenticated;

alter table public.patients enable row level security;
alter table public.patients force row level security;
create policy patients_select on public.patients for select to authenticated
  using (clinic_id = (select private.current_clinic_id()));
create policy patients_insert on public.patients for insert to authenticated
  with check (clinic_id = (select private.current_clinic_id()));
create policy patients_update on public.patients for update to authenticated
  using (clinic_id = (select private.current_clinic_id()))
  with check (clinic_id = (select private.current_clinic_id()));
create policy patients_delete_doctor on public.patients for delete to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));

alter table public.cases enable row level security;
alter table public.cases force row level security;
create policy cases_select on public.cases for select to authenticated
  using (clinic_id = (select private.current_clinic_id()));
create policy cases_insert on public.cases for insert to authenticated
  with check (
    clinic_id = (select private.current_clinic_id())
    and exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id()))
  );
create policy cases_update on public.cases for update to authenticated
  using (clinic_id = (select private.current_clinic_id()))
  with check (
    clinic_id = (select private.current_clinic_id())
    and exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id()))
  );
create policy cases_delete_doctor on public.cases for delete to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));

alter table public.visits enable row level security;
alter table public.visits force row level security;
create policy visits_select on public.visits for select to authenticated
  using (clinic_id = (select private.current_clinic_id()));
create policy visits_insert on public.visits for insert to authenticated
  with check (
    clinic_id = (select private.current_clinic_id())
    and exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id()))
  );
create policy visits_update on public.visits for update to authenticated
  using (clinic_id = (select private.current_clinic_id()))
  with check (
    clinic_id = (select private.current_clinic_id())
    and exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id()))
  );
create policy visits_delete_doctor on public.visits for delete to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));

alter table public.schedule_templates enable row level security;
alter table public.schedule_templates force row level security;
create policy schedule_templates_select on public.schedule_templates for select to authenticated
  using (clinic_id = (select private.current_clinic_id()));
create policy schedule_templates_insert_doctor on public.schedule_templates for insert to authenticated
  with check (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));
create policy schedule_templates_update_doctor on public.schedule_templates for update to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()))
  with check (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));
create policy schedule_templates_delete_doctor on public.schedule_templates for delete to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));

alter table public.schedule_template_items enable row level security;
alter table public.schedule_template_items force row level security;
create policy schedule_template_items_select on public.schedule_template_items for select to authenticated
  using (exists (
    select 1 from public.schedule_templates t
    where t.id = template_id and t.clinic_id = (select private.current_clinic_id())
  ));
create policy schedule_template_items_insert_doctor on public.schedule_template_items for insert to authenticated
  with check (
    (select private.is_doctor()) and exists (
      select 1 from public.schedule_templates t
      where t.id = template_id and t.clinic_id = (select private.current_clinic_id())
    )
  );
create policy schedule_template_items_update_doctor on public.schedule_template_items for update to authenticated
  using (
    (select private.is_doctor()) and exists (
      select 1 from public.schedule_templates t
      where t.id = template_id and t.clinic_id = (select private.current_clinic_id())
    )
  )
  with check (
    (select private.is_doctor()) and exists (
      select 1 from public.schedule_templates t
      where t.id = template_id and t.clinic_id = (select private.current_clinic_id())
    )
  );
create policy schedule_template_items_delete_doctor on public.schedule_template_items for delete to authenticated
  using (
    (select private.is_doctor()) and exists (
      select 1 from public.schedule_templates t
      where t.id = template_id and t.clinic_id = (select private.current_clinic_id())
    )
  );

alter table public.care_events enable row level security;
alter table public.care_events force row level security;
create policy care_events_select on public.care_events for select to authenticated
  using (clinic_id = (select private.current_clinic_id()));
create policy care_events_insert on public.care_events for insert to authenticated
  with check (
    clinic_id = (select private.current_clinic_id())
    and exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id()))
  );
create policy care_events_update on public.care_events for update to authenticated
  using (clinic_id = (select private.current_clinic_id()))
  with check (
    clinic_id = (select private.current_clinic_id())
    and exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id()))
  );
create policy care_events_delete_doctor on public.care_events for delete to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));

alter table public.documents enable row level security;
alter table public.documents force row level security;
create policy documents_select on public.documents for select to authenticated
  using (clinic_id = (select private.current_clinic_id()));
create policy documents_insert on public.documents for insert to authenticated
  with check (
    clinic_id = (select private.current_clinic_id())
    and (patient_id is null or exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id())))
  );
create policy documents_update on public.documents for update to authenticated
  using (clinic_id = (select private.current_clinic_id()))
  with check (
    clinic_id = (select private.current_clinic_id())
    and (patient_id is null or exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id())))
  );
create policy documents_delete_doctor on public.documents for delete to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));

alter table public.document_cleanup enable row level security;
alter table public.document_cleanup force row level security;
create policy cleanup_select on public.document_cleanup for select to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));
create policy cleanup_insert on public.document_cleanup for insert to authenticated
  with check (clinic_id = (select private.current_clinic_id()));
create policy cleanup_delete on public.document_cleanup for delete to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));

alter table public.contact_log enable row level security;
alter table public.contact_log force row level security;
create policy contact_log_select on public.contact_log for select to authenticated
  using (clinic_id = (select private.current_clinic_id()));
create policy contact_log_insert on public.contact_log for insert to authenticated
  with check (
    clinic_id = (select private.current_clinic_id())
    and exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id()))
  );
create policy contact_log_delete_doctor on public.contact_log for delete to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));

-- No update policy: a recorded consent is never edited, only added or (by a doctor) removed.
alter table public.consents enable row level security;
alter table public.consents force row level security;
create policy consents_select on public.consents for select to authenticated
  using (clinic_id = (select private.current_clinic_id()));
create policy consents_insert on public.consents for insert to authenticated
  with check (
    clinic_id = (select private.current_clinic_id())
    and exists (select 1 from public.patients p where p.id = patient_id and p.clinic_id = (select private.current_clinic_id()))
    and (document_id is null or exists (
      select 1 from public.documents d
      where d.id = document_id and d.patient_id = consents.patient_id and d.clinic_id = (select private.current_clinic_id())
    ))
  );
create policy consents_delete_doctor on public.consents for delete to authenticated
  using (clinic_id = (select private.current_clinic_id()) and (select private.is_doctor()));

-- =========================================================================
-- Storage: private bucket for captures. Path: {clinic_id}/{patient_id|inbox}/{uuid}.{ext}
-- =========================================================================

insert into storage.buckets (id, name, public, allowed_mime_types)
values ('documents', 'documents', false, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy documents_bucket_select on storage.objects for select to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = (select private.current_clinic_id())::text
  );

create policy documents_bucket_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = (select private.current_clinic_id())::text
  );

-- Only paths without a live document row may be deleted through the API.
create policy documents_bucket_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = (select private.current_clinic_id())::text
    and not exists (
      select 1 from public.documents d
      where d.storage_path = storage.objects.name and d.clinic_id = (select private.current_clinic_id())
    )
  );

-- =========================================================================
-- Views (security_invoker so the caller's RLS applies)
-- =========================================================================

create view public.care_event_status
with (security_invoker = true) as
select
  ce.*,
  case
    when ce.completed_at is not null then 'done'
    when ce.skipped_reason is not null then 'skipped'
    when private.today_ist() > ce.due_to then 'overdue'
    when private.today_ist() >= ce.due_from then 'due'
    else 'upcoming'
  end as status
from public.care_events ce;

-- Latest visit of each case; the snapshot picks the open case's row.
create view public.latest_visits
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
order by v.case_id, v.visit_date desc, v.created_at desc;

-- attempts_30d: rows on or after the IST date 30 days before today.
create view public.patient_contact_summary
with (security_invoker = true) as
select distinct on (c.patient_id)
  c.patient_id,
  c.clinic_id,
  c.outcome  as last_outcome,
  c.channel  as last_channel,
  c.created_at as last_contact_at,
  (count(*) filter (
    where c.created_at >= (((now() at time zone 'Asia/Kolkata')::date - 30)::timestamp at time zone 'Asia/Kolkata')
  ) over (partition by c.patient_id))::int as attempts_30d
from public.contact_log c
order by c.patient_id, c.created_at desc, c.id desc;

-- Mirrors computeFollowUpRisk in lib/risk.ts; first matching rule wins.
create view public.patient_followup_risk
with (security_invoker = true) as
select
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
left join lateral (
  select k.id, k.phase
  from public.cases k
  where k.patient_id = p.id and k.phase not in ('completed', 'discontinued')
  limit 1
) oc on true
left join lateral (
  select v.next_visit_date
  from public.visits v
  where v.case_id = oc.id
  order by v.visit_date desc, v.created_at desc
  limit 1
) lv on true
left join lateral (
  select exists (
    select 1
    from public.care_events ce
    join public.schedule_template_items sti on sti.id = ce.template_item_id
    where ce.case_id = oc.id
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
    where cl.patient_id = p.id and cl.outcome <> 'automated_reminder'
    order by cl.created_at desc
    limit 2
  ) x
) rc on true;

grant select on public.care_event_status to authenticated;
grant select on public.latest_visits to authenticated;
grant select on public.patient_contact_summary to authenticated;
grant select on public.patient_followup_risk to authenticated;

-- =========================================================================
-- Onboarding
-- =========================================================================

-- Definer: clinics and profiles have no insert policy for users. Refuses a second profile.
create function private.create_clinic_and_profile(clinic_name text, doctor_full_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_clinic_id uuid;
  new_template_id uuid;
begin
  if exists (select 1 from public.profiles where id = (select auth.uid())) then
    raise exception 'Profile already exists for this user';
  end if;

  insert into public.clinics (name) values (clinic_name)
    returning id into new_clinic_id;

  insert into public.profiles (id, clinic_id, full_name, role)
    values ((select auth.uid()), new_clinic_id, doctor_full_name, 'doctor');

  insert into public.schedule_templates (clinic_id, name, is_default)
    values (new_clinic_id, 'Orthodontic schedule', true)
    returning id into new_template_id;

  insert into public.schedule_template_items
    (template_id, code, name, kind, anchor, offset_start_days, offset_end_days, is_critical, sort_order)
  values
    (new_template_id, 'progress_records', 'Progress records', 'records', 'start', 300, 390, false, 10),
    (new_template_id, 'final_records', 'Final records', 'records', 'debond', 0, 14, false, 20),
    (new_template_id, 'retention_1m', 'Retainer check, 1 month', 'visit', 'debond', 28, 42, true, 30),
    (new_template_id, 'retention_3m', 'Retainer check, 3 months', 'visit', 'debond', 84, 105, true, 40),
    (new_template_id, 'retention_6m', 'Retainer check, 6 months', 'visit', 'debond', 175, 196, true, 50),
    (new_template_id, 'retention_12m', 'Retainer check, 12 months', 'visit', 'debond', 358, 379, true, 60),
    (new_template_id, 'retention_24m', 'Retainer check, 24 months', 'visit', 'debond', 723, 744, true, 70);

  return new_clinic_id;
end;
$$;

revoke execute on function private.create_clinic_and_profile(text, text) from public, anon;
grant execute on function private.create_clinic_and_profile(text, text) to authenticated;

create function public.create_clinic_and_profile(clinic_name text, doctor_full_name text)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.create_clinic_and_profile(clinic_name, doctor_full_name);
$$;

revoke execute on function public.create_clinic_and_profile(text, text) from public, anon;
grant execute on function public.create_clinic_and_profile(text, text) to authenticated;

-- Event triggers fire without an EXECUTE check, so no API role needs this
-- (created by the dashboard, hence guarded).
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

-- =========================================================================
-- Application functions (security invoker: the caller's RLS applies)
-- =========================================================================

-- p_patient keys: name, clinic_patient_no, phone, alt_phone, address, date_of_birth, sex,
-- guardian_name, guardian_relation, guardian_phone, referred_by. Returns the patient id.
-- Same clinic + name + date of birth + contact number reuses person_id, so a
-- re-registered patient stays one person; siblings on one parent's phone differ by name.
create function public.create_patient_with_case(p_patient jsonb, p_case jsonb, p_care_events jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  c uuid := private.current_clinic_id();
  v_name text := nullif(btrim(coalesce(p_patient->>'name', '')), '');
  v_dob date := nullif(p_patient->>'date_of_birth', '')::date;
  v_phone_digits text := right(regexp_replace(coalesce(p_patient->>'phone', ''), '\D', '', 'g'), 10);
  v_guardian_digits text := right(regexp_replace(coalesce(p_patient->>'guardian_phone', ''), '\D', '', 'g'), 10);
  v_contact text;
  v_person_id uuid;
  v_patient_id uuid;
  v_case_id uuid;
begin
  if c is null then raise exception 'clinic_required'; end if;
  if v_name is null then raise exception 'name_required'; end if;
  perform private.assert_guardian(v_dob, p_patient->>'guardian_name', p_patient->>'guardian_phone');

  v_contact := private.contact_digits(v_dob, v_phone_digits, v_guardian_digits);
  if v_contact is not null then
    select p.person_id into v_person_id
    from public.patients p
    where p.clinic_id = c
      and lower(btrim(p.name)) = lower(v_name)
      and p.date_of_birth is not distinct from v_dob
      and private.contact_digits(p.date_of_birth, p.phone_digits, p.guardian_phone_digits) = v_contact
    order by p.created_at desc
    limit 1;
  end if;

  insert into public.patients (
    clinic_id, clinic_patient_no, name, phone, alt_phone, address, date_of_birth, sex,
    guardian_name, guardian_relation, guardian_phone, referred_by, person_id, created_by
  ) values (
    c,
    nullif(btrim(coalesce(p_patient->>'clinic_patient_no', '')), ''),
    v_name,
    nullif(btrim(coalesce(p_patient->>'phone', '')), ''),
    nullif(btrim(coalesce(p_patient->>'alt_phone', '')), ''),
    nullif(btrim(coalesce(p_patient->>'address', '')), ''),
    v_dob,
    nullif(p_patient->>'sex', ''),
    nullif(btrim(coalesce(p_patient->>'guardian_name', '')), ''),
    nullif(btrim(coalesce(p_patient->>'guardian_relation', '')), ''),
    nullif(btrim(coalesce(p_patient->>'guardian_phone', '')), ''),
    nullif(btrim(coalesce(p_patient->>'referred_by', '')), ''),
    coalesce(v_person_id, gen_random_uuid()),
    (select auth.uid())
  )
  returning id into v_patient_id;

  v_case_id := private.insert_case(v_patient_id, p_case);
  perform private.insert_care_events(v_case_id, v_patient_id, p_care_events);
  return v_patient_id;
end;
$$;

-- Optimistic lock on updated_at. p_changes holds only the keys to change: those of
-- create_patient_with_case plus status.
create function public.update_patient(p_patient_id uuid, p_expected_updated_at timestamptz, p_changes jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  o public.patients%rowtype;
  v jsonb;
  v_dob date;
begin
  select * into o from public.patients where id = p_patient_id for update;
  if not found then raise exception 'patient_not_found'; end if;
  if o.updated_at is distinct from p_expected_updated_at then
    raise exception 'stale_patient' using errcode = 'P0001';
  end if;

  v := to_jsonb(o) || coalesce(p_changes, '{}'::jsonb);
  v_dob := nullif(v->>'date_of_birth', '')::date;
  if nullif(btrim(coalesce(v->>'name', '')), '') is null then raise exception 'name_required'; end if;
  perform private.assert_guardian(v_dob, v->>'guardian_name', v->>'guardian_phone');

  update public.patients set
    name = btrim(v->>'name'),
    clinic_patient_no = nullif(btrim(coalesce(v->>'clinic_patient_no', '')), ''),
    phone = nullif(btrim(coalesce(v->>'phone', '')), ''),
    alt_phone = nullif(btrim(coalesce(v->>'alt_phone', '')), ''),
    address = nullif(btrim(coalesce(v->>'address', '')), ''),
    date_of_birth = v_dob,
    sex = nullif(v->>'sex', ''),
    guardian_name = nullif(btrim(coalesce(v->>'guardian_name', '')), ''),
    guardian_relation = nullif(btrim(coalesce(v->>'guardian_relation', '')), ''),
    guardian_phone = nullif(btrim(coalesce(v->>'guardian_phone', '')), ''),
    referred_by = nullif(btrim(coalesce(v->>'referred_by', '')), ''),
    status = v->>'status'
  where id = p_patient_id;
end;
$$;

-- Optimistic lock on updated_at. Closing the case (completed or discontinued)
-- stamps closed_date (default today) and marks its open events case_closed.
create function public.save_case(p_case_id uuid, p_expected_updated_at timestamptz, p_changes jsonb, p_care_events jsonb)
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

-- A second open case violates cases_one_open_per_patient (23505); the app maps it to case_already_open.
create function public.open_case(p_patient_id uuid, p_case jsonb, p_care_events jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_case_id uuid;
begin
  perform 1 from public.patients where id = p_patient_id for update;
  if not found then raise exception 'patient_not_found'; end if;
  v_case_id := private.insert_case(p_patient_id, p_case);
  perform private.insert_care_events(v_case_id, p_patient_id, p_care_events);
  return v_case_id;
end;
$$;

-- Idempotent on client_request_id. Phase rules mirror phaseAfterVisit in lib/ortho.ts.
create function public.record_visit(p_visit jsonb, p_care_events jsonb)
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
    select id into v_id from public.visits where client_request_id = v_request;
    if found then return v_id; end if;
  end if;

  select * into v_case from public.cases where id = (p_visit->>'case_id')::uuid for update;
  if not found then raise exception 'case_not_found'; end if;

  -- A concurrent replay may have committed while this call waited for the case lock.
  if v_request is not null then
    select id into v_id from public.visits where client_request_id = v_request;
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
  returning id into v_id;

  perform private.insert_care_events(v_case.id, v_case.patient_id, p_care_events);
  return v_id;
end;
$$;

create function public.assign_document_atomic(p_document_id uuid, p_patient_id uuid, p_doc_type text, p_doc_date date, p_care_event_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare c uuid := private.current_clinic_id(); old_event uuid; old_patient uuid;
begin
  if c is null then raise exception 'Clinic required'; end if;
  perform 1 from public.patients where id = p_patient_id and clinic_id = c for update;
  if not found then raise exception 'Patient unavailable'; end if;
  select care_event_id, patient_id into old_event, old_patient from public.documents where id = p_document_id and clinic_id = c for update;
  if not found then raise exception 'Document unavailable'; end if;
  if old_patient is not null and old_patient is distinct from p_patient_id then raise exception 'Document already belongs to another patient'; end if;
  -- Do not silently move already linked clinical evidence or reverse a completed event.
  if old_event is not null and (old_event is distinct from p_care_event_id or old_patient is distinct from p_patient_id) then
    raise exception 'Document already linked to a care event';
  end if;
  if p_care_event_id is not null then
    perform 1 from public.care_events where id = p_care_event_id and patient_id = p_patient_id and clinic_id = c
      and skipped_reason is null and (completed_at is null or document_id = p_document_id)
      and (document_id is null or document_id = p_document_id) for update;
    if not found then raise exception 'Care event unavailable or already completed'; end if;
  end if;
  update public.documents set patient_id = p_patient_id, doc_type = p_doc_type, doc_date = p_doc_date, care_event_id = p_care_event_id
    where id = p_document_id and clinic_id = c;
  if not found then raise exception 'Document update failed'; end if;
  if p_care_event_id is not null then
    update public.care_events set completed_at = coalesce(completed_at, now()), document_id = p_document_id
      where id = p_care_event_id and patient_id = p_patient_id and clinic_id = c;
    if not found then raise exception 'Care event update failed'; end if;
  end if;
end $$;

create function public.delete_document_queued(p_document_id uuid)
returns text language plpgsql security invoker set search_path = '' as $$
declare c uuid := private.current_clinic_id(); path text;
begin
  if c is null or not coalesce(private.is_doctor(), false) then raise exception 'Doctor required'; end if;
  select storage_path into path from public.documents where id = p_document_id and clinic_id = c for update;
  if not found then raise exception 'Document unavailable'; end if;
  -- If this fails, the row is not deleted.
  insert into public.document_cleanup(clinic_id,storage_path) values(c,path) on conflict do nothing;
  delete from public.documents where id = p_document_id and clinic_id = c;
  if not found then raise exception 'Document deletion failed'; end if;
  return path;
end $$;

revoke all on function public.create_patient_with_case(jsonb, jsonb, jsonb) from public, anon;
revoke all on function public.update_patient(uuid, timestamptz, jsonb) from public, anon;
revoke all on function public.save_case(uuid, timestamptz, jsonb, jsonb) from public, anon;
revoke all on function public.open_case(uuid, jsonb, jsonb) from public, anon;
revoke all on function public.record_visit(jsonb, jsonb) from public, anon;
revoke all on function public.assign_document_atomic(uuid, uuid, text, date, uuid) from public, anon;
revoke all on function public.delete_document_queued(uuid) from public, anon;
grant execute on function public.create_patient_with_case(jsonb, jsonb, jsonb) to authenticated;
grant execute on function public.update_patient(uuid, timestamptz, jsonb) to authenticated;
grant execute on function public.save_case(uuid, timestamptz, jsonb, jsonb) to authenticated;
grant execute on function public.open_case(uuid, jsonb, jsonb) to authenticated;
grant execute on function public.record_visit(jsonb, jsonb) to authenticated;
grant execute on function public.assign_document_atomic(uuid, uuid, text, date, uuid) to authenticated;
grant execute on function public.delete_document_queued(uuid) to authenticated;

-- Anon gets nothing in public: tables, then views.
revoke all on all tables in schema public from anon;
revoke select on public.care_event_status, public.latest_visits, public.patient_contact_summary, public.patient_followup_risk from anon;
