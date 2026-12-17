"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/types";
import { getCurrentUser, isDemoActive } from "@/lib/auth";
import { todayInClinicTimezone, toISODate } from "@/lib/today";
import { normalizeVisitDate } from "@/lib/visitDate";
import {
  getDemoPatientDetail,
  getDemoStore,
  markDemoCareEventDone,
  openDemoCase,
  recordDemoVisit,
  saveDemoCase,
  updateDemoPatient,
  type DemoCaseInput,
  type DemoPatientChanges,
} from "@/lib/demo-data";
import { isDuplicateRequest } from "@/lib/idempotency";
import { genericError, isUuid, patientFieldErrors } from "@/lib/actionBoundary";
import { phaseAfterVisit, type CasePhase, type VisitType } from "@/lib/ortho";
import { generateCaseSchedule, type ScheduleTemplateItem } from "@/lib/schedule";
import { getT } from "@/lib/i18n/server";
import { readDentalCase, type DentalCase } from "@/lib/dental";
import { getDisabledTreatments } from "@/lib/dental-settings";
import type { MessageKey } from "@/lib/i18n/messages";

export interface ActionResult {
  error: string | null;
}

/** Every page that renders per-patient schedule/visit/risk data. */
function revalidatePatientViews(patientId: string) {
  revalidatePath("/(app)", "layout");
  revalidatePath(`/patients/${patientId}`);
  revalidatePath("/patients");
  revalidatePath("/today");
  revalidatePath("/calls");
}

export async function setCareEventCompletion(
  careEventId: string, patientId: string, value: string, undo: boolean,
): Promise<ActionResult & { completionToken?: string }> {
  const { t } = await getT();
  const todayIso = toISODate(todayInClinicTimezone());
  const completedOn = undo ? value.slice(0, 10) : value;
  if (!z.iso.date().safeParse(completedOn).success || completedOn > todayIso ||
      (undo && !z.iso.datetime().safeParse(value).success)) {
    return { error: t("visits.error.invalidDate") };
  }
  // Keep the selected day in IST and give each completion its own undo token.
  const completedAt = undo ? value
    : new Date(Date.parse(`${completedOn}T00:00:00Z`) + randomInt(18 * 60 * 60 * 1000)).toISOString();
  const cookieStore = await cookies();
  if (isDemoActive(cookieStore)) {
    const detail = getDemoPatientDetail(patientId);
    const event = detail?.careEvents.find((item) => item.id === careEventId);
    if (!event || (undo ? event.completed_at !== completedAt : event.status !== "due" && event.status !== "overdue")) {
      return { error: t("patientDetail.error.markDoneFailed") };
    }
    markDemoCareEventDone(careEventId, undo ? null : completedAt);
    revalidatePatientViews(patientId);
    return { error: null, completionToken: undo ? undefined : completedAt };
  }

  if (!isUuid(careEventId) || !isUuid(patientId)) return { error: t("patientDetail.error.markDoneFailed") };
  try {
    const [supabase, me] = await Promise.all([createClient(), getCurrentUser()]);
    const update = supabase.from("care_events")
      .update({ completed_at: undo ? null : completedAt })
      .eq("id", careEventId)
      .eq("patient_id", patientId)
      .eq("clinic_id", me.clinicId)
      .is("skipped_reason", null)
      .lte("due_from", todayIso);
    const { data, error } = await (undo ? update.eq("completed_at", completedAt) : update.is("completed_at", null))
      .select("id").maybeSingle();
    if (error) return { error: genericError("setCareEventCompletion", error, t) };
    if (!data) return { error: t("patientDetail.error.markDoneFailed") };

    revalidatePatientViews(patientId);
    return { error: null, completionToken: undo ? undefined : completedAt };
  } catch {
    return { error: t("patientDetail.error.dbConnection") };
  }
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/**
 * Database and demo-store errors by message; first match wins. Keep "connection" and "unavailable" out of
 * the copy: the offline queue treats those words as retryable, and anything unmapped is permanent.
 */
const ERROR_KEYS: [RegExp, MessageKey][] = [
  [/next_visit_required/, "visits.error.nextVisitRequired"],
  [/case_closed/, "patientDetail.error.caseClosed"],
  [/stale_case/, "patientDetail.error.staleCase"],
  [/stale_patient/, "patientDetail.error.stale"],
  [/guardian_required/, "patientDetail.error.guardianRequired"],
  [/dob_in_future/, "patientDetail.error.dobFuture"],
  [/invalid_date_of_birth/, "patientDetail.error.dobInvalid"],
  [/name_required/, "patientDetail.error.nameRequired"],
  [/appliance_required/, "patientDetail.error.applianceRequired"],
  [/discontinued_reason_required/, "patientDetail.error.discontinuedReason"],
  [/debond_required/, "patientDetail.error.debondRequired"],
  [/case_not_found|patient_not_found/, "patientDetail.error.caseNotFound"],
  [/patients_clinic_card_no_uniq/, "patients.error.duplicateCardNo"],
];

function mapError(err: unknown, t: (key: MessageKey) => string): string {
  const message = err instanceof Error ? err.message
    : typeof err === "object" && err && "message" in err ? String((err as { message: unknown }).message) : "";
  const hit = ERROR_KEYS.find(([re]) => re.test(message));
  if (hit) return t(hit[1]);
  const code = typeof err === "object" && err && "code" in err ? String((err as { code: unknown }).code) : "";
  // Bad dates, enums, ranges and ids: the user's input, not a fault. Never show the database text.
  if (["22P02", "22007", "22008", "23514"].includes(code) || /violates check constraint|invalid input syntax/.test(message)) {
    return t("patientDetail.error.invalidInput");
  }
  return genericError("patient action", err, t);
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** The clinic's default schedule as the generator wants it. */
async function readTemplate(supabase: Supabase): Promise<ScheduleTemplateItem[]> {
  const { data: template, error } = await supabase.from("schedule_templates").select("id").eq("is_default", true).maybeSingle();
  if (error) throw error;
  if (!template) return [];
  const { data: items, error: itemsError } = await supabase.from("schedule_template_items")
    .select("id, code, name, kind, anchor, offset_start_days, offset_end_days, is_critical").eq("template_id", template.id);
  if (itemsError) throw itemsError;
  return (items ?? []).map((i) => ({
    id: i.id, code: i.code, name: i.name, kind: i.kind as "visit" | "records", anchor: i.anchor as "start" | "debond",
    offsetStartDays: i.offset_start_days, offsetEndDays: i.offset_end_days, isCritical: i.is_critical,
  }));
}

/** Events for anchors that are known; the database skips ones the case already has. */
async function careEventsFor(supabase: Supabase, anchors: { startDate: string | null; debondDate: string | null }): Promise<Json> {
  if (!anchors.startDate && !anchors.debondDate) return [];
  const events = generateCaseSchedule(anchors, await readTemplate(supabase), new Set(), todayInClinicTimezone());
  return events.map((e) => ({
    template_item_id: e.templateItemId, name: e.name, kind: e.kind,
    due_from: toISODate(e.dueFrom), due_to: toISODate(e.dueTo), skipped_reason: e.skippedReason,
  }));
}

/**
 * A retainer check attended: complete the earliest open retention event whose window has opened by the visit date.
 * Best effort; the visit is already saved, so a failure here is logged and staff can still tap Mark done.
 */
async function completeRetentionEvent(supabase: Supabase, caseId: string, visitDate: string): Promise<void> {
  const { data, error } = await supabase.from("care_events")
    .select("id, due_from, schedule_template_items!inner(code)")
    .eq("case_id", caseId).is("completed_at", null).is("skipped_reason", null)
    .like("schedule_template_items.code", "retention_%").lte("due_from", visitDate)
    .order("due_from", { ascending: true }).limit(1);
  const event = data?.[0];
  if (error || !event) {
    if (error) console.error("completeRetentionEvent lookup:", error);
    return;
  }
  const { error: updateError } = await supabase.from("care_events")
    .update({ completed_at: `${visitDate}T05:00:00.000Z` }).eq("id", event.id).is("completed_at", null);
  if (updateError) console.error("completeRetentionEvent update:", updateError);
}

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

// ---------------------------------------------------------------------------
// Visits
// ---------------------------------------------------------------------------

const VISIT_TYPES = ["consultation", "records", "start", "adjustment", "aligner_check", "emergency", "debond", "retainer_check", "procedure", "review"] as const;
const RATINGS = ["good", "fair", "poor"] as const;
const optionalInt = (max: number) => z.preprocess(blank, z.coerce.number().int().min(0).max(max).optional());
const optionalText = z.string().trim().max(500).optional();

const visitSchema = z.object({
  visitType: z.enum(VISIT_TYPES),
  visitDate: z.iso.date().optional().or(z.literal("")),
  upperWire: optionalText,
  lowerWire: optionalText,
  elastics: optionalText,
  bracketsRebonded: optionalText,
  alignerTray: optionalInt(200),
  traysGivenThrough: optionalInt(200),
  oralHygiene: z.preprocess(blank, z.enum(RATINGS).optional()),
  compliance: z.preprocess(blank, z.enum(RATINGS).optional()),
  notes: z.string().max(4000).optional(),
  nextVisitDate: z.iso.date().optional().or(z.literal("")),
  // Idempotency key from the offline queue / client (optional, backwards compatible).
  clientRequestId: z.uuid().optional().or(z.literal("")),
});

function validVisit(specialty: string | undefined, visit: z.infer<typeof visitSchema>) {
  if (!specialty || specialty === "orthodontics") return !["procedure", "review"].includes(visit.visitType);
  return ["consultation", "start", "procedure", "review", "emergency"].includes(visit.visitType)
    && !visit.upperWire && !visit.lowerWire && !visit.elastics && !visit.bracketsRebonded
    && visit.alignerTray === undefined && visit.traysGivenThrough === undefined;
}

export async function recordVisit(patientId: string, caseId: string, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const raw = Object.fromEntries(formData.entries());
  const parsed = visitSchema.safeParse({
    ...raw,
    visitDate: normalizeVisitDate(raw.visitDate),
    nextVisitDate: normalizeVisitDate(raw.nextVisitDate),
  });
  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0] ?? "");
    return { error: t(field === "visitDate" || field === "nextVisitDate" ? "visits.error.invalidDate" : "visits.error.invalid") };
  }
  const v = parsed.data;
  const todayIso = toISODate(todayInClinicTimezone());
  const visitDate = v.visitDate || todayIso;
  if (visitDate > todayIso || (v.nextVisitDate && v.nextVisitDate < visitDate)) return { error: t("visits.error.invalidDate") };
  if (!caseId) return { error: t("patientDetail.error.caseNotFound") };

  const clientRequestId = v.clientRequestId || undefined;
  const brackets = (v.bracketsRebonded ?? "").split(/[,\s]+/).filter(Boolean);
  const cookieStore = await cookies();

  if (isDemoActive(cookieStore)) {
    const existing = getDemoStore().cases.find((c) => c.id === caseId && c.patientId === patientId);
    if (!existing) return { error: t("patientDetail.error.caseNotFound") };
    if (!validVisit(existing.specialty, v)) return { error: t("visits.error.invalid") };
    try {
      recordDemoVisit(caseId, {
        visitDate, visitType: v.visitType, upperWire: v.upperWire, lowerWire: v.lowerWire, elastics: v.elastics,
        bracketsRebonded: brackets, alignerTray: v.alignerTray ?? null, traysGivenThrough: v.traysGivenThrough ?? null,
        oralHygiene: v.oralHygiene ?? null, compliance: v.compliance ?? null, notes: v.notes,
        nextVisitDate: v.nextVisitDate || null,
      }, clientRequestId);
    } catch (err) {
      return { error: mapError(err, t) };
    }
    revalidatePatientViews(patientId);
    return { error: null };
  }

  if (!isUuid(patientId) || !isUuid(caseId)) return { error: t("patientDetail.error.caseNotFound") };
  try {
    const [supabase, me] = await Promise.all([createClient(), getCurrentUser()]);
    const { data: c, error: caseError } = await supabase.from("cases")
      .select("phase, specialty, start_date, debond_date").eq("id", caseId).eq("patient_id", patientId).eq("clinic_id", me.clinicId).maybeSingle();
    if (caseError) return { error: mapError(caseError, t) };
    if (!c) return { error: t("patientDetail.error.caseNotFound") };

    // As record_visit: a phase change from this visit makes its anchor date known.
    const phaseChanges = phaseAfterVisit(c.phase as CasePhase, v.visitType as VisitType) !== c.phase;
    if (!validVisit(c.specialty, v)) return { error: t("visits.error.invalid") };
    const careEvents = phaseChanges && c.specialty === "orthodontics" ? await careEventsFor(supabase, {
      startDate: v.visitType === "start" ? c.start_date ?? visitDate : c.start_date,
      debondDate: v.visitType === "debond" ? visitDate : c.debond_date,
    }) : [];

    const { error } = await supabase.rpc("record_visit", {
      p_visit: {
        case_id: caseId, client_request_id: clientRequestId ?? null, visit_date: visitDate, visit_type: v.visitType,
        upper_wire: v.upperWire ?? null, lower_wire: v.lowerWire ?? null, elastics: v.elastics ?? null,
        brackets_rebonded: brackets, aligner_tray: v.alignerTray ?? null, trays_given_through: v.traysGivenThrough ?? null,
        oral_hygiene: v.oralHygiene ?? null, compliance: v.compliance ?? null, notes: v.notes ?? null,
        next_visit_date: v.nextVisitDate || null,
      } as Json,
      p_care_events: careEvents,
    });
    // A unique violation on our own idempotency key means an earlier attempt already stored this visit.
    if (error && !isDuplicateRequest(error, clientRequestId)) return { error: mapError(error, t) };

    // A replayed duplicate was handled by the first attempt; do not complete a second event.
    if (!error && v.visitType === "retainer_check") await completeRetentionEvent(supabase, caseId, visitDate);

    revalidatePatientViews(patientId);
    return { error: null };
  } catch (err) {
    return { error: mapError(err, t) };
  }
}

// ---------------------------------------------------------------------------
// Cases
// ---------------------------------------------------------------------------

const PHASES = ["consultation", "records", "awaiting_start", "active", "retention", "completed", "discontinued"] as const;
const RETAINERS = ["fixed", "clear", "hawley", "none"] as const;
const PROBLEMS = ["crowding", "spacing", "crossbite", "open_bite", "deep_bite", "overjet", "impacted", "other"];

/** An empty field clears the value (null); a field missing from the form stays undefined, so the case keeps it. */
const clearable = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === "" ? null : v), schema.nullable().optional());
const caseDate = clearable(z.iso.date());
const caseText = clearable(z.string().trim().max(2000));
const caseInt = (min: number, max: number) => clearable(z.coerce.number().int().min(min).max(max));

const caseSchema = z.object({
  phase: z.enum(PHASES).optional(),
  applianceType: clearable(z.string().trim().min(1).max(60)),
  alignerBrand: caseText,
  alignerTotalTrays: caseInt(1, 200),
  trayChangeDays: caseInt(1, 60),
  recallWeeks: caseInt(1, 26),
  angleClass: clearable(z.enum(["I", "II_1", "II_2", "III"])),
  overjetMm: clearable(z.coerce.number().min(-20).max(40)),
  overbiteMm: clearable(z.coerce.number().min(-20).max(40)),
  problemNotes: caseText,
  estimatedMonths: caseInt(1, 120),
  planNotes: caseText,
  consultationDate: caseDate,
  startDate: caseDate,
  debondDate: caseDate,
  closedDate: caseDate,
  retainerUpper: clearable(z.enum(RETAINERS)),
  retainerLower: clearable(z.enum(RETAINERS)),
  retentionInstructions: caseText,
  discontinuedReason: caseText,
});
type CaseFields = z.infer<typeof caseSchema> & Partial<DentalCase> & { problems?: string[]; extractions?: string[] };

const CASE_COLUMNS: Record<keyof CaseFields, string> = {
  specialty: "specialty", treatment: "treatment", teeth: "teeth",
  phase: "phase", applianceType: "appliance_type", alignerBrand: "aligner_brand", alignerTotalTrays: "aligner_total_trays",
  trayChangeDays: "tray_change_days", recallWeeks: "recall_weeks", angleClass: "angle_class", overjetMm: "overjet_mm",
  overbiteMm: "overbite_mm", problemNotes: "problem_notes", estimatedMonths: "estimated_months", planNotes: "plan_notes",
  consultationDate: "consultation_date", startDate: "start_date", debondDate: "debond_date", closedDate: "closed_date",
  retainerUpper: "retainer_upper", retainerLower: "retainer_lower", retentionInstructions: "retention_instructions",
  discontinuedReason: "discontinued_reason", problems: "problems", extractions: "extractions",
};

/** Case form fields, or null when one is invalid. Columns that cannot be null keep their value when left empty. */
function parseCaseForm(formData: FormData): CaseFields | null {
  const raw: Record<string, unknown> = {};
  for (const key of Object.keys(caseSchema.shape)) if (formData.has(key)) raw[key] = formData.get(key);
  const parsed = caseSchema.safeParse(raw);
  if (!parsed.success) return null;
  const fields: CaseFields = { ...parsed.data };
  if (formData.has("specialty") || formData.has("treatment") || formData.has("teeth")) {
    const dental = readDentalCase(formData);
    if (!dental) return null;
    Object.assign(fields, dental);
    if (dental.specialty !== "orthodontics") {
      if (fields.phase === "retention" || fields.debondDate || fields.alignerBrand || fields.alignerTotalTrays) return null;
      fields.applianceType = "none";
    }
  }
  for (const key of ["applianceType", "trayChangeDays", "recallWeeks"] as const) if (fields[key] === null) delete fields[key];
  if (fields.specialty && fields.specialty !== "orthodontics") return fields;
  fields.problems = formData.getAll("problems").map(String).filter((p) => PROBLEMS.includes(p));
  const teeth = String(formData.get("extractions") ?? "").split(/[,\s]+/).filter(Boolean);
  if (teeth.some((tooth) => !/^[1-4][1-8]$/.test(tooth))) return null;
  fields.extractions = teeth;
  return fields;
}

/** Defined values only, under their column names. */
function caseJson(fields: CaseFields): Json {
  return Object.fromEntries(
    Object.entries(fields).filter(([, v]) => v !== undefined).map(([k, v]) => [CASE_COLUMNS[k as keyof CaseFields], v]),
  ) as Json;
}

function matchesCase(fields: CaseFields, current: Partial<DentalCase>) {
  const specialty = current.specialty ?? "orthodontics";
  if (fields.specialty === undefined) return specialty === "orthodontics";
  return fields.specialty === specialty && fields.treatment === (current.treatment ?? "orthodontic_care");
}

export async function saveCase(caseId: string, expectedUpdatedAt: string, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const fields = parseCaseForm(formData);
  if (!fields || !expectedUpdatedAt) return { error: t("patientDetail.error.invalidInput") };

  const cookieStore = await cookies();
  if (isDemoActive(cookieStore)) {
    const existing = getDemoStore().cases.find((c) => c.id === caseId);
    if (!existing) return { error: t("patientDetail.error.caseNotFound") };
    if (!matchesCase(fields, existing)) return { error: t("dental.invalid") };
    try {
      saveDemoCase(caseId, fields as Partial<DemoCaseInput>, expectedUpdatedAt);
    } catch (err) {
      return { error: mapError(err, t) };
    }
    revalidatePatientViews(existing.patientId);
    return { error: null };
  }

  if (!isUuid(caseId)) return { error: t("patientDetail.error.caseNotFound") };
  try {
    const [supabase, me] = await Promise.all([createClient(), getCurrentUser()]);
    const { data: c, error: caseError } = await supabase.from("cases")
      .select("patient_id, specialty, treatment, start_date, debond_date, discontinued_reason").eq("id", caseId).eq("clinic_id", me.clinicId).maybeSingle();
    if (caseError) return { error: mapError(caseError, t) };
    if (!c) return { error: t("patientDetail.error.caseNotFound") };
    if (!matchesCase(fields, c)) return { error: t("dental.invalid") };
    // The RPC does not check this; the table CHECK would surface as a database message.
    const reason = fields.discontinuedReason === undefined ? c.discontinued_reason : fields.discontinuedReason;
    if (fields.phase === "discontinued" && !reason?.trim()) return { error: t("patientDetail.error.discontinuedReason") };

    const debondDate = fields.debondDate === undefined ? c.debond_date : fields.debondDate;
    // Retention checks hang off the debond date; without it the patient would vanish from every list.
    if (fields.phase === "retention" && !debondDate) return { error: t("patientDetail.error.debondRequired") };
    const careEvents = c.specialty !== "orthodontics" ? [] : await careEventsFor(supabase, {
      startDate: fields.startDate === undefined ? c.start_date : fields.startDate,
      debondDate,
    });
    const { error } = await supabase.rpc("save_case", {
      p_case_id: caseId, p_expected_updated_at: expectedUpdatedAt, p_changes: caseJson(fields), p_care_events: careEvents,
    });
    if (error) return { error: mapError(error, t) };
    revalidatePatientViews(c.patient_id);
    return { error: null };
  } catch (err) {
    return { error: mapError(err, t) };
  }
}

export async function openCase(patientId: string, formData: FormData): Promise<ActionResult & { caseId?: string }> {
  const { t } = await getT();
  const fields = parseCaseForm(formData);
  if (!fields) return { error: t("patientDetail.error.invalidInput") };
  if (!fields.applianceType) return { error: t("patientDetail.error.applianceRequired") };
  try {
    if ((await getDisabledTreatments()).includes(fields.treatment ?? "orthodontic_care")) return { error: t("dental.disabled") };
  } catch {
    return { error: t("patientDetail.error.dbConnection") };
  }
  if (fields.phase === "retention" && !fields.debondDate) return { error: t("patientDetail.error.debondRequired") };
  if ((fields.phase === "completed" || fields.phase === "discontinued") && !fields.closedDate) {
    fields.closedDate = toISODate(todayInClinicTimezone());
  }

  const cookieStore = await cookies();
  if (isDemoActive(cookieStore)) {
    try {
      const caseId = openDemoCase(patientId, fields as DemoCaseInput);
      revalidatePatientViews(patientId);
      return { error: null, caseId };
    } catch (err) {
      return { error: mapError(err, t) };
    }
  }

  if (!isUuid(patientId)) return { error: t("patientDetail.error.caseNotFound") };
  if (fields.phase === "discontinued" && !fields.discontinuedReason?.trim()) {
    return { error: t("patientDetail.error.discontinuedReason") };
  }
  try {
    const supabase = await createClient();
    const careEvents = fields.specialty && fields.specialty !== "orthodontics" ? [] :
      await careEventsFor(supabase, { startDate: fields.startDate ?? null, debondDate: fields.debondDate ?? null });
    const { data: caseId, error } = await supabase.rpc("open_case", { p_patient_id: patientId, p_case: caseJson(fields), p_care_events: careEvents });
    if (error) return { error: mapError(error, t) };
    revalidatePatientViews(patientId);
    return { error: null, caseId };
  } catch (err) {
    return { error: mapError(err, t) };
  }
}

// ---------------------------------------------------------------------------
// Patient
// ---------------------------------------------------------------------------

const PATIENT_FIELDS = {
  name: "name", clinicPatientNo: "clinic_patient_no", dateOfBirth: "date_of_birth", sex: "sex", phone: "phone",
  altPhone: "alt_phone", address: "address", guardianName: "guardian_name", guardianRelation: "guardian_relation",
  guardianPhone: "guardian_phone", referredBy: "referred_by",
} as const;

/**
 * Edit from the patient modal. Fields are named as PatientInput's keys; only those in the form change.
 * `expectedUpdatedAt` is the version the editor loaded: the only client value trusted for the optimistic lock.
 */
export async function updatePatient(patientId: string, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const expectedUpdatedAt = String(formData.get("expectedUpdatedAt") ?? "");
  if (!expectedUpdatedAt) return { error: t("patientDetail.error.invalidInput") };

  const changes: Record<string, string | null> = {};
  for (const key of Object.keys(PATIENT_FIELDS) as (keyof typeof PATIENT_FIELDS)[]) {
    if (!formData.has(key)) continue;
    const value = String(formData.get(key)).trim();
    if (key === "name" && !value) return { error: t("patientDetail.error.nameRequired") };
    changes[key] = value || null;
  }
  const dob = changes.dateOfBirth;
  if (dob && !z.iso.date().safeParse(dob).success) return { error: t("patientDetail.error.dobInvalid") };
  if (dob && dob > toISODate(todayInClinicTimezone())) return { error: t("patientDetail.error.dobFuture") };
  const invalid = Object.values(patientFieldErrors(changes))[0];
  if (invalid) return { error: t(invalid) };

  const cookieStore = await cookies();
  if (isDemoActive(cookieStore)) {
    try {
      updateDemoPatient(patientId, changes as DemoPatientChanges, expectedUpdatedAt);
    } catch (err) {
      return { error: mapError(err, t) };
    }
    revalidatePatientViews(patientId);
    return { error: null };
  }

  if (!isUuid(patientId)) return { error: t("patientDetail.error.caseNotFound") };
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("update_patient", {
      p_patient_id: patientId,
      p_expected_updated_at: expectedUpdatedAt,
      p_changes: Object.fromEntries(
        Object.entries(changes).map(([k, v]) => [PATIENT_FIELDS[k as keyof typeof PATIENT_FIELDS], v]),
      ) as Json,
    });
    if (error) return { error: error.code === "23505" ? t("patients.error.duplicateCardNo") : mapError(error, t) };
    revalidatePatientViews(patientId);
    return { error: null };
  } catch (err) {
    return { error: mapError(err, t) };
  }
}
