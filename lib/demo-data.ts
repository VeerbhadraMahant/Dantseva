import fs from "node:fs";
import path from "node:path";
import { todayInClinicTimezone, toISODate, WORKLIST_DAYS } from "@/lib/today";
import { parseLocalDate } from "@/lib/format";
import { isManualContact } from "@/lib/followUp";
import { computeFollowUpRisk } from "@/lib/risk";
import { isTooth, isTreatment, TREATMENTS } from "@/lib/dental";
import { compareTreatmentRisk, patientRows } from "@/lib/snapshotRows";
import {
  contactPhone,
  DEFAULT_WIRES,
  KNOWN_APPLIANCES,
  defaultRecallWeeks,
  isOpenPhase,
  nextVisitRequired,
  phaseAfterVisit,
  validatePatientInput,
  type CasePhase,
  type PatientInput,
  type Rating,
  type VisitType,
} from "@/lib/ortho";
import { DEFAULT_ORTHO_SCHEDULE, generateCaseSchedule, type ScheduleTemplateItem } from "@/lib/schedule";
import type { CaseRow, ClinicSnapshot, LatestVisit, OpenEvent, PatientRow } from "@/lib/snapshot";
import type { Database } from "@/lib/supabase/types";
import type { CareEventStatus, ContactOutcome, PatientStatus } from "@/lib/supabase/enums";
import seedSpec from "./demo-seed.json";

type Tables = Database["public"]["Tables"];

const DEMO_CLINIC_ID = "00000000-0000-0000-0000-000000000002";
/** Same defaults as the clinics table. */
export const DEMO_CLINIC = { name: "Dantseva Demo Clinic", riskAtRiskDays: 7, riskLostDays: 30, waitingStartDays: 30 };

export interface DemoPatientRecord {
  id: string;
  clinicPatientNo: string | null;
  name: string;
  phone: string | null;
  altPhone: string | null;
  address: string | null;
  dateOfBirth: string | null;
  sex: string | null;
  guardianName: string | null;
  guardianRelation: string | null;
  guardianPhone: string | null;
  referredBy: string | null;
  status: PatientStatus;
  personId: string;
  createdAt: string;
  updatedAt: string;
}

export interface DemoCaseRecord {
  id: string;
  patientId: string;
  specialty?: string;
  treatment?: string;
  teeth?: number[];
  phase: CasePhase;
  applianceType: string;
  alignerBrand: string | null;
  alignerTotalTrays: number | null;
  trayChangeDays: number;
  recallWeeks: number;
  angleClass: string | null;
  overjetMm: number | null;
  overbiteMm: number | null;
  problems: string[];
  problemNotes: string | null;
  extractions: string[];
  estimatedMonths: number | null;
  planNotes: string | null;
  consultationDate: string | null;
  startDate: string | null;
  debondDate: string | null;
  closedDate: string | null;
  retainerUpper: string | null;
  retainerLower: string | null;
  retentionInstructions: string | null;
  discontinuedReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DemoVisitRecord {
  id: string;
  patient_id: string;
  case_id: string;
  visit_date: string;
  visit_type: VisitType;
  upper_wire: string | null;
  lower_wire: string | null;
  elastics: string | null;
  brackets_rebonded: string[];
  aligner_tray: number | null;
  trays_given_through: number | null;
  oral_hygiene: Rating | null;
  compliance: Rating | null;
  notes: string | null;
  next_visit_date: string | null;
  created_at: string;
  /** Offline-queue idempotency key; a replay with the same key is ignored. */
  client_request_id?: string;
}

export interface DemoCareEventRecord {
  id: string;
  patientId: string;
  caseId: string;
  /** Code of the schedule template item (its id in the demo template). */
  templateItemId: string;
  name: string;
  kind: "visit" | "records";
  dueFrom: string;
  dueTo: string;
  completedAt: string | null;
  skippedReason: string | null;
}

export interface DemoContactRecord {
  id: string;
  channel: "call" | "whatsapp";
  outcome: ContactOutcome;
  notes: string | null;
  created_at: string;
  client_request_id?: string;
}

export interface DemoDocumentRecord {
  id: string;
  clinic_id: string;
  doc_type: string;
  doc_date: string | null;
  source: string;
  storage_path: string;
  ocr_status: "pending" | "done" | "failed" | "skipped";
  ocr_text: string | null;
  created_at: string;
  patient_id: string | null;
  data_url?: string | null;
  /** Which engine read the text (local | tesseract | pdf-text | mixed). */
  ocr_engine?: string | null;
  ocr_pages?: import("./ocrPages").PageCoverage | null;
  ocr_reviewed_at?: string | null;
}

interface DemoDoctorProfile {
  fullName: string;
  degree: string | null;
  yearsOfExperience: number | null;
}

export interface DemoStoreState {
  /** Bumped when the shape changes; an older file is discarded. */
  version: 2;
  /** IST date the dataset was generated for; a new day regenerates it so dates stay relative to today. */
  seededOn: string;
  doctorProfile?: DemoDoctorProfile;
  disabledTreatments?: string[];
  patients: DemoPatientRecord[];
  cases: DemoCaseRecord[];
  visits: DemoVisitRecord[];
  careEvents: DemoCareEventRecord[];
  contacts: Record<string, DemoContactRecord[]>;
  documents: DemoDocumentRecord[];
}

const STORE_FILE_PATH = process.env.DANTSEVA_DEMO_STORE_PATH ?? path.join(process.cwd(), ".dantseva-demo-store.json");

declare global {
  var __dantseva_demo_store__: DemoStoreState | undefined;
  var __dantseva_demo_snapshot_cache__: ClinicSnapshot | null | undefined;
  var __dantseva_demo_detail_cache__: Map<string, { todayIso: string; data: unknown }> | undefined;
}

// ---------------------------------------------------------------------------
// Schedule template (the clinic default; Task 8 edits the real one in settings)
// ---------------------------------------------------------------------------

export const DEMO_SCHEDULE_ITEMS: ScheduleTemplateItem[] = DEFAULT_ORTHO_SCHEDULE.map((item) => ({ ...item, id: item.code }));
const CRITICAL_ITEMS = new Set(DEMO_SCHEDULE_ITEMS.filter((item) => item.isCritical).map((item) => item.id));

const iso = (date: Date) => toISODate(date);
const shift = (base: Date, days: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
/** IST calendar date of a timestamp. */
const istDate = (stamp: string) => iso(todayInClinicTimezone(new Date(stamp)));
const digits10 = (value: string | null | undefined) => (value ?? "").replace(/\D/g, "").slice(-10);

let idCounter = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(idCounter++).toString(36)}`;

function eventStatus(e: { completedAt: string | null; skippedReason: string | null; dueFrom: string; dueTo: string }, todayIso: string): CareEventStatus {
  if (e.completedAt) return "done";
  if (e.skippedReason) return "skipped";
  if (todayIso > e.dueTo) return "overdue";
  if (todayIso >= e.dueFrom) return "due";
  return "upcoming";
}

/** Events for anchors that are known but not yet generated for the case (once per case and item). */
function newCareEvents(c: DemoCaseRecord, existing: DemoCareEventRecord[], generatedOn: Date): DemoCareEventRecord[] {
  if (c.specialty && c.specialty !== "orthodontics") return [];
  const have = new Set(existing.filter((e) => e.caseId === c.id).map((e) => e.templateItemId));
  return generateCaseSchedule({ startDate: c.startDate, debondDate: c.debondDate }, DEMO_SCHEDULE_ITEMS, have, generatedOn).map((g) => ({
    id: `${c.id}:${g.templateItemId}`,
    patientId: c.patientId,
    caseId: c.id,
    templateItemId: g.templateItemId,
    name: g.name,
    kind: g.kind as "visit" | "records",
    dueFrom: iso(g.dueFrom),
    dueTo: iso(g.dueTo),
    completedAt: null,
    skippedReason: g.skippedReason,
  }));
}

// ---------------------------------------------------------------------------
// Synthetic practice (lib/demo-seed.json is shared with scripts/seed.mjs)
// ---------------------------------------------------------------------------

interface SeedVisit { ago: number; type: VisitType; next: number | null; upper?: string; lower?: string; tray?: number; given?: number | null }
interface SeedPatient {
  key: string; name: string; ageYears: number; sinceBday: number; sex: string; phone: string | null;
  guardian: { name: string; relation: string; phone: string } | null;
  status: PatientStatus; phase: CasePhase; appliance: string; alignerTotal: number | null; trayDays: number; recall: number;
  consultAgo: number | null; startAgo: number | null; debondAgo: number | null; closedAgo: number | null; reason: string | null;
  retainers: { upper: string; lower: string } | null; done: string[]; visits: SeedVisit[];
  contacts: { ago: number; outcome: ContactOutcome; channel: "call" | "whatsapp" }[];
}

function buildSeedStore(today: Date): DemoStoreState {
  const day = (ago: number) => iso(shift(today, -ago));
  const stamp = (ago: number, time = "04:30:00") => `${day(ago)}T${time}Z`;
  const store: DemoStoreState = {
    version: 2, seededOn: iso(today), patients: [], cases: [], visits: [], careEvents: [], contacts: {},
    documents: JSON.parse(JSON.stringify(INITIAL_DEMO_DOCUMENTS)),
  };

  for (const s of seedSpec as unknown as SeedPatient[]) {
    const createdAgo = s.consultAgo ?? s.startAgo ?? 0;
    const dob = iso(new Date(today.getFullYear() - s.ageYears, today.getMonth(), today.getDate() - s.sinceBday));
    store.patients.push({
      id: s.key, clinicPatientNo: `OR-${s.key.slice(-2)}`, name: s.name, phone: s.phone, altPhone: null, address: null,
      dateOfBirth: dob, sex: s.sex, guardianName: s.guardian?.name ?? null, guardianRelation: s.guardian?.relation ?? null,
      guardianPhone: s.guardian?.phone ?? null, referredBy: null, status: s.status, personId: `person-${s.key}`,
      createdAt: stamp(createdAgo), updatedAt: stamp(createdAgo),
    });

    const c: DemoCaseRecord = {
      id: `${s.key}-c1`, patientId: s.key, phase: s.phase, applianceType: s.appliance,
      specialty: "orthodontics", treatment: "orthodontic_care", teeth: [],
      alignerBrand: s.appliance === "clear_aligners" ? "Synthetic Aligners" : null, alignerTotalTrays: s.alignerTotal,
      trayChangeDays: s.trayDays, recallWeeks: s.recall, angleClass: null, overjetMm: null, overbiteMm: null, problems: [],
      problemNotes: null, extractions: [], estimatedMonths: null, planNotes: null,
      consultationDate: s.consultAgo === null ? null : day(s.consultAgo),
      startDate: s.startAgo === null ? null : day(s.startAgo),
      debondDate: s.debondAgo === null ? null : day(s.debondAgo),
      closedDate: s.closedAgo === null ? null : day(s.closedAgo),
      retainerUpper: s.retainers?.upper ?? null, retainerLower: s.retainers?.lower ?? null, retentionInstructions: null,
      discontinuedReason: s.reason, createdAt: stamp(createdAgo), updatedAt: stamp(createdAgo),
    };
    store.cases.push(c);

    s.visits.forEach((v, i) => store.visits.push({
      id: `${s.key}-v${i + 1}`, patient_id: s.key, case_id: c.id, visit_date: day(v.ago), visit_type: v.type,
      upper_wire: v.upper ?? null, lower_wire: v.lower ?? null, elastics: null, brackets_rebonded: [],
      aligner_tray: v.tray ?? null, trays_given_through: v.given ?? null, oral_hygiene: null, compliance: null, notes: null,
      next_visit_date: v.next === null ? null : iso(shift(today, v.next)), created_at: stamp(v.ago, `05:${String(i % 60).padStart(2, "0")}:00`),
    }));

    // Each anchor generates its events when it becomes known, as in the database.
    const events = [
      ...(s.startAgo === null ? [] : newCareEvents({ ...c, debondDate: null }, [], shift(today, -s.startAgo))),
      ...(s.debondAgo === null ? [] : newCareEvents({ ...c, startDate: null }, [], shift(today, -s.debondAgo))),
    ];
    for (const e of events) {
      if (s.done.includes(e.templateItemId)) e.completedAt = `${e.dueFrom}T05:00:00.000Z`;
      else if (!isOpenPhase(s.phase)) e.skippedReason = "case_closed";
      store.careEvents.push(e);
    }

    if (s.contacts.length) {
      store.contacts[s.key] = s.contacts.map((contact, i) => ({
        id: `c-seed-${s.key}-${i}`, channel: contact.channel, outcome: contact.outcome, notes: null, created_at: stamp(contact.ago, "06:00:00"),
      }));
    }
  }
  return store;
}

export const INITIAL_DEMO_DOCUMENTS: DemoDocumentRecord[] = [
  {
    id: "doc-demo-1",
    clinic_id: "demo-clinic-id",
    doc_type: "scan",
    doc_date: "2026-11-15",
    source: "camera",
    storage_path: "demo/inbox/doc-demo-1.jpg",
    ocr_status: "done",
    ocr_text: "PANORAMIC RADIOGRAPH (OPG) REPORT\nSynthetic patient | all permanent teeth erupted except 18, 28, 38, 48.\nNo periapical pathology. Mild crowding lower anterior segment.",
    created_at: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
    patient_id: null,
  },
  {
    id: "doc-demo-2",
    clinic_id: "demo-clinic-id",
    doc_type: "report",
    doc_date: "2026-11-18",
    source: "whatsapp",
    storage_path: "demo/inbox/doc-demo-2.jpg",
    ocr_status: "done",
    ocr_text: "CEPHALOMETRIC ANALYSIS\nSNA 82, SNB 78, ANB 4 (skeletal Class II tendency).\nOverjet 6 mm, overbite 4 mm. Upper incisor proclined.",
    created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
    patient_id: null,
  },
  {
    id: "doc-demo-3",
    clinic_id: "demo-clinic-id",
    doc_type: "register_page",
    doc_date: "2026-11-20",
    source: "camera",
    storage_path: "demo/opd-register/doc-demo-3.jpg",
    ocr_status: "done",
    ocr_text: "OPD REGISTER - DANTSEVA CLINIC\nDate: 2026-11-20\n1. Synthetic Patient A - adjustment - 0.016 NiTi upper\n2. Synthetic Patient B - aligner check - tray 8\n3. Synthetic Patient C - new consultation",
    created_at: new Date(Date.now() - 3600000 * 6).toISOString(),
    patient_id: null,
  },
];

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export function getDemoStore(): DemoStoreState {
  const todayIso = iso(todayInClinicTimezone());
  const cached = globalThis.__dantseva_demo_store__;
  if (cached && cached.seededOn === todayIso) return cached;

  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE_PATH, "utf8")) as DemoStoreState;
      if (parsed && parsed.version === 2 && parsed.seededOn === todayIso && Array.isArray(parsed.patients)) {
        globalThis.__dantseva_demo_store__ = parsed;
        return parsed;
      }
    }
  } catch {
    // If reading fails, fall back to fresh
  }

  const fresh = buildSeedStore(todayInClinicTimezone());
  invalidateDemoCache();
  saveDemoStore(fresh);
  return fresh;
}

export function saveDemoStore(store: DemoStoreState): void {
  globalThis.__dantseva_demo_store__ = store;
  try {
    fs.writeFileSync(STORE_FILE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // Graceful fallback if fs is restricted
  }
}

export function getDemoDoctorProfile(): DemoDoctorProfile {
  return getDemoStore().doctorProfile ?? { fullName: "Dr. Demo", degree: "BDS, MDS", yearsOfExperience: 12 };
}

export function setDemoDoctorProfile(profile: DemoDoctorProfile): void {
  saveDemoStore({ ...getDemoStore(), doctorProfile: profile });
}

export function getDemoDisabledTreatments(): string[] {
  return [...(getDemoStore().disabledTreatments ?? [])];
}

export function setDemoDisabledTreatments(ids: string[]): void {
  if (ids.some((id) => !TREATMENTS.includes(id))) throw new Error("invalid_treatment");
  commit({ ...getDemoStore(), disabledTreatments: [...new Set(ids)] });
}

export function resetDemoStore(): void {
  saveDemoStore(buildSeedStore(todayInClinicTimezone()));
  invalidateDemoCache();
}

export function invalidateDemoCache(): void {
  globalThis.__dantseva_demo_snapshot_cache__ = null;
  globalThis.__dantseva_demo_detail_cache__?.clear();
}

/** Write the store and drop derived caches. */
function commit(store: DemoStoreState): void {
  saveDemoStore(store);
  invalidateDemoCache();
}

// ---------------------------------------------------------------------------
// Derived state: follow-up risk, snapshot rows, patient detail
// ---------------------------------------------------------------------------

function patientContacts(store: DemoStoreState, patientId: string): DemoContactRecord[] {
  return (store.contacts[patientId] ?? [])
    .map((contact): DemoContactRecord =>
      contact.channel === "whatsapp" && contact.outcome === "reached" &&
      (contact.notes === "Automated WhatsApp reminder sent" || /^Automated (reminder sent:|Bot reminder sent \()/.test(contact.notes ?? ""))
        ? { ...contact, outcome: "automated_reminder" }
        : contact,
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

function latestVisitOf(store: DemoStoreState, caseId: string): DemoVisitRecord | null {
  let latest: DemoVisitRecord | null = null;
  for (const v of store.visits) {
    if (v.case_id !== caseId) continue;
    if (!latest || v.visit_date > latest.visit_date || (v.visit_date === latest.visit_date && v.created_at >= latest.created_at)) latest = v;
  }
  return latest;
}

function dentalFields(c: DemoCaseRecord) {
  return { specialty: c.specialty ?? "orthodontics", treatment: c.treatment ?? "orthodontic_care", teeth: [...(c.teeth ?? [])] };
}

function deriveFor(store: DemoStoreState, p: DemoPatientRecord, today: Date) {
  const todayIso = iso(today);
  const openCases = store.cases.filter((c) => c.patientId === p.id && isOpenPhase(c.phase));
  const events = store.careEvents.filter((e) => e.patientId === p.id).map((e) => ({ ...e, status: eventStatus(e, todayIso) }));
  const contacts = patientContacts(store, p.id);
  const noAnswerStreak = contacts.filter((c) => isManualContact(c.outcome)).slice(0, 2)
    .filter((c) => c.outcome === "no_answer" || c.outcome === "wrong_number").length;
  return (openCases.length ? openCases : [null]).map((openCase) => {
    const latest = openCase ? latestVisitOf(store, openCase.id) : null;
    const nextVisitDate = latest?.next_visit_date ?? null;
    const risk = computeFollowUpRisk({
      patientStatus: p.status,
      hasOpenCase: openCase !== null,
      phase: openCase?.phase ?? null,
      nextVisitDate: nextVisitDate ? parseLocalDate(nextVisitDate) : null,
      hasOverdueCriticalEvent: !!openCase && events.some((e) => e.caseId === openCase.id && e.status === "overdue" && CRITICAL_ITEMS.has(e.templateItemId)),
      recentContactNoAnswerStreak: noAnswerStreak,
      today,
      riskAtRiskDays: DEMO_CLINIC.riskAtRiskDays,
      riskLostDays: DEMO_CLINIC.riskLostDays,
    });
    return { openCase, latest, events, contacts, noAnswerStreak, nextVisitDate, risk };
  });
}

export function getDemoSnapshot(): ClinicSnapshot {
  const today = todayInClinicTimezone();
  const todayIso = iso(today);
  const cached = globalThis.__dantseva_demo_snapshot_cache__;
  if (cached && cached.today === todayIso) return cached;

  const store = getDemoStore();
  const weekEnd = iso(shift(today, WORKLIST_DAYS - 1));
  const caseRows = store.patients.flatMap((p) => deriveFor(store, p, today).map((d): PatientRow => {
    const caseRow: CaseRow | null = d.openCase && {
      ...dentalFields(d.openCase),
      id: d.openCase.id, phase: d.openCase.phase, applianceType: d.openCase.applianceType,
      alignerTotalTrays: d.openCase.alignerTotalTrays, trayChangeDays: d.openCase.trayChangeDays, recallWeeks: d.openCase.recallWeeks,
      consultationDate: d.openCase.consultationDate, startDate: d.openCase.startDate, debondDate: d.openCase.debondDate,
      createdAt: istDate(d.openCase.createdAt),
    };
    const latestVisit: LatestVisit | null = d.latest && {
      id: d.latest.id, caseId: d.latest.case_id, visitDate: d.latest.visit_date, visitType: d.latest.visit_type,
      upperWire: d.latest.upper_wire, lowerWire: d.latest.lower_wire, alignerTray: d.latest.aligner_tray,
      traysGivenThrough: d.latest.trays_given_through, nextVisitDate: d.latest.next_visit_date,
    };
    const openEvents: OpenEvent[] = d.events
      .filter((e) => d.openCase && e.caseId === d.openCase.id)
      .filter((e) => e.status === "due" || e.status === "overdue" || (e.status === "upcoming" && e.dueTo <= weekEnd))
      .sort((a, b) => a.dueTo.localeCompare(b.dueTo))
      .map((e) => ({ id: e.id, name: e.name, kind: e.kind, dueFrom: e.dueFrom, dueTo: e.dueTo, status: e.status as OpenEvent["status"] }));
    const last = d.contacts[0];
    return {
      id: p.id, name: p.name, clinicPatientNo: p.clinicPatientNo, dateOfBirth: p.dateOfBirth, sex: p.sex, phone: p.phone,
      guardianName: p.guardianName, guardianPhone: p.guardianPhone,
      contactPhone: contactPhone({ phone: p.phone, guardianPhone: p.guardianPhone, dateOfBirth: p.dateOfBirth }, today),
      status: p.status, openCase: caseRow, latestVisit, risk: d.risk, nextVisitDate: d.nextVisitDate, noAnswerStreak: d.noAnswerStreak,
      lastContact: last ? { outcome: last.outcome, channel: last.channel, at: last.created_at } : null, openEvents,
    };
  })).sort((a, b) => a.name.localeCompare(b.name));

  const snapshot: ClinicSnapshot = {
    clinic: {
      name: DEMO_CLINIC.name, riskAtRiskDays: DEMO_CLINIC.riskAtRiskDays, riskLostDays: DEMO_CLINIC.riskLostDays,
      waitingStartDays: DEMO_CLINIC.waitingStartDays, wireOptions: [...DEFAULT_WIRES], applianceOptions: [...KNOWN_APPLIANCES],
      disabledTreatments: getDemoDisabledTreatments(),
    },
    rows: patientRows(caseRows), caseRows, today: todayIso,
  };
  globalThis.__dantseva_demo_snapshot_cache__ = snapshot;
  return snapshot;
}

type PatientRowDb = Tables["patients"]["Row"];
type CaseRowDb = Tables["cases"]["Row"];
type VisitRowDb = Tables["visits"]["Row"];

const toPatientRow = (p: DemoPatientRecord): PatientRowDb => ({
  id: p.id, clinic_id: DEMO_CLINIC_ID, clinic_patient_no: p.clinicPatientNo, name: p.name, phone: p.phone, alt_phone: p.altPhone,
  address: p.address, date_of_birth: p.dateOfBirth, sex: p.sex, guardian_name: p.guardianName, guardian_relation: p.guardianRelation,
  guardian_phone: p.guardianPhone, referred_by: p.referredBy, status: p.status, person_id: p.personId,
  phone_digits: digits10(p.phone) || null, guardian_phone_digits: digits10(p.guardianPhone) || null,
  created_by: null, created_at: p.createdAt, updated_at: p.updatedAt,
});

const toCaseRow = (c: DemoCaseRecord): CaseRowDb => ({
  ...dentalFields(c),
  id: c.id, clinic_id: DEMO_CLINIC_ID, patient_id: c.patientId, phase: c.phase, angle_class: c.angleClass, overjet_mm: c.overjetMm,
  overbite_mm: c.overbiteMm, problems: c.problems, problem_notes: c.problemNotes, appliance_type: c.applianceType,
  aligner_brand: c.alignerBrand, aligner_total_trays: c.alignerTotalTrays, tray_change_days: c.trayChangeDays,
  extractions: c.extractions, estimated_months: c.estimatedMonths, plan_notes: c.planNotes, consultation_date: c.consultationDate,
  start_date: c.startDate, debond_date: c.debondDate, closed_date: c.closedDate, recall_weeks: c.recallWeeks,
  retainer_upper: c.retainerUpper, retainer_lower: c.retainerLower, retention_instructions: c.retentionInstructions,
  discontinued_reason: c.discontinuedReason, created_by: null, created_at: c.createdAt, updated_at: c.updatedAt,
});

/** Demo visits shaped like `visits` table rows, for pages that share live-data rendering. */
export function demoVisitsToRecords(visits: DemoVisitRecord[]): VisitRowDb[] {
  return visits.map((v) => ({
    id: v.id, patient_id: v.patient_id, case_id: v.case_id, clinic_id: DEMO_CLINIC_ID, visit_date: v.visit_date,
    visit_type: v.visit_type, upper_wire: v.upper_wire, lower_wire: v.lower_wire, elastics: v.elastics,
    brackets_rebonded: v.brackets_rebonded, aligner_tray: v.aligner_tray, trays_given_through: v.trays_given_through,
    oral_hygiene: v.oral_hygiene, compliance: v.compliance, notes: v.notes, next_visit_date: v.next_visit_date,
    client_request_id: v.client_request_id ?? null, created_by: null, created_at: v.created_at,
  }));
}

function computeDemoPatientDetail(id: string, today: Date) {
  const store = getDemoStore();
  const p = store.patients.find((x) => x.id === id);
  if (!p) return null;
  const [d] = deriveFor(store, p, today).sort(compareTreatmentRisk);
  const cases = store.cases.filter((c) => c.patientId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  return {
    patient: toPatientRow(p),
    cases: cases.map(toCaseRow),
    openCase: d.openCase ? toCaseRow(d.openCase) : null,
    careEvents: d.events.map((e) => ({
      id: e.id, case_id: e.caseId, patient_id: e.patientId, template_item_id: e.templateItemId, name: e.name, kind: e.kind,
      due_from: e.dueFrom, due_to: e.dueTo, completed_at: e.completedAt, skipped_reason: e.skippedReason, status: e.status,
    })).sort((a, b) => a.due_from.localeCompare(b.due_from) || a.id.localeCompare(b.id)),
    visits: store.visits.filter((v) => v.patient_id === id)
      .sort((a, b) => b.visit_date.localeCompare(a.visit_date) || b.created_at.localeCompare(a.created_at)),
    documents: store.documents.filter((doc) => doc.patient_id === id),
    contacts: d.contacts,
    risk: { risk: d.risk, next_visit_date: d.nextVisitDate, no_answer_streak: d.noAnswerStreak, case_id: d.openCase?.id ?? null, phase: d.openCase?.phase ?? null },
  };
}

export type DemoPatientDetailResult = NonNullable<ReturnType<typeof computeDemoPatientDetail>>;

export function getDemoPatientDetail(id: string): DemoPatientDetailResult | null {
  const today = todayInClinicTimezone();
  const todayIso = iso(today);
  const cache = (globalThis.__dantseva_demo_detail_cache__ ??= new Map());
  const cached = cache.get(id);
  if (cached && cached.todayIso === todayIso) return cached.data as DemoPatientDetailResult;
  const result = computeDemoPatientDetail(id, today);
  if (result) cache.set(id, { todayIso, data: result });
  return result;
}

// ---------------------------------------------------------------------------
// Store operations: the same rules as the database functions
// ---------------------------------------------------------------------------

export type DemoPatientInput = PatientInput & { altPhone?: string | null; address?: string | null };
export type DemoPatientChanges = Partial<DemoPatientInput> & { status?: PatientStatus };
export type DemoCaseInput = Partial<Omit<DemoCaseRecord, "id" | "patientId" | "createdAt" | "updatedAt">> & { applianceType: string };
export interface DemoVisitInput {
  visitDate?: string;
  visitType: VisitType;
  upperWire?: string | null;
  lowerWire?: string | null;
  elastics?: string | null;
  bracketsRebonded?: string[];
  alignerTray?: number | null;
  traysGivenThrough?: number | null;
  oralHygiene?: Rating | null;
  compliance?: Rating | null;
  notes?: string | null;
  nextVisitDate?: string | null;
}

const clean = (v: string | null | undefined) => v?.trim() || null;

function assertPatientRules(input: PatientInput, today: Date): void {
  const errors = validatePatientInput(input, today);
  if (errors.name) throw new Error("name_required");
  if (errors.dateOfBirth) throw new Error(errors.dateOfBirth === "patients.error.dobFuture" ? "dob_in_future" : "invalid_date_of_birth");
  if (errors.guardianName || errors.guardianPhone) throw new Error("guardian_required");
}

function contactDigits(p: { phone: string | null; guardianPhone: string | null; dateOfBirth: string | null }, today: Date): string | null {
  return digits10(contactPhone(p, today)) || null;
}

const PATIENT_STATUSES = ["active", "transferred", "closed"];

/** The CHECK constraints of the cases table. */
function assertCaseChecks(c: DemoCaseRecord): void {
  const bad = (message: string) => Object.assign(new Error(message), { code: "23514" });
  const { specialty, treatment, teeth } = dentalFields(c);
  if (!isTreatment(specialty, treatment)) throw bad("invalid_treatment");
  if (teeth.some((n) => !isTooth(n)) || new Set(teeth).size !== teeth.length) throw bad("invalid_teeth");
  if (specialty !== "orthodontics" && (c.applianceType !== "none" || c.phase === "retention")) throw bad("invalid_specialty");
  if (!Number.isInteger(c.recallWeeks) || c.recallWeeks < 1 || c.recallWeeks > 26) throw bad("cases_recall_weeks_check");
  if (!Number.isInteger(c.trayChangeDays) || c.trayChangeDays < 1 || c.trayChangeDays > 60) throw bad("cases_tray_change_days_check");
  if (c.alignerTotalTrays !== null && !(Number.isInteger(c.alignerTotalTrays) && c.alignerTotalTrays > 0)) throw bad("cases_aligner_total_trays_check");
}

/** Unique index on (clinic, lower(clinic_patient_no)) where not null. */
function assertPatientChecks(store: DemoStoreState, p: DemoPatientRecord): void {
  if (!PATIENT_STATUSES.includes(p.status)) throw Object.assign(new Error("patients_status_check"), { code: "23514" });
  const no = p.clinicPatientNo?.toLowerCase();
  if (no && store.patients.some((o) => o.id !== p.id && o.clinicPatientNo?.toLowerCase() === no)) {
    throw Object.assign(new Error('duplicate key value violates unique constraint "patients_clinic_card_no_uniq"'), { code: "23505" });
  }
}

function buildCase(patientId: string, input: DemoCaseInput, today: Date): DemoCaseRecord {
  const specialty = input.specialty ?? "orthodontics";
  const treatment = input.treatment ?? "orthodontic_care";
  if (getDemoDisabledTreatments().includes(treatment)) throw new Error("treatment_disabled");
  const appliance = specialty === "orthodontics" ? input.applianceType.trim() : "none";
  if (!appliance) throw new Error("appliance_required");
  const phase = input.phase ?? "consultation";
  if (phase === "discontinued" && !clean(input.discontinuedReason)) throw new Error("discontinued_reason_required");
  if (phase === "retention" && !input.debondDate) throw new Error("debond_required");
  const now = new Date().toISOString();
  const record: DemoCaseRecord = {
    id: nextId("c"), patientId, phase, applianceType: appliance,
    specialty, treatment, teeth: [...(input.teeth ?? [])],
    alignerBrand: clean(input.alignerBrand), alignerTotalTrays: input.alignerTotalTrays ?? null, trayChangeDays: input.trayChangeDays ?? 14,
    recallWeeks: input.recallWeeks ?? defaultRecallWeeks(appliance), angleClass: input.angleClass ?? null,
    overjetMm: input.overjetMm ?? null, overbiteMm: input.overbiteMm ?? null, problems: input.problems ?? [],
    problemNotes: clean(input.problemNotes), extractions: input.extractions ?? [], estimatedMonths: input.estimatedMonths ?? null,
    planNotes: clean(input.planNotes), consultationDate: input.consultationDate || null, startDate: input.startDate || null,
    debondDate: input.debondDate || null, closedDate: isOpenPhase(phase) ? null : input.closedDate || iso(today),
    retainerUpper: clean(input.retainerUpper), retainerLower: clean(input.retainerLower),
    retentionInstructions: clean(input.retentionInstructions), discontinuedReason: phase === "discontinued" ? clean(input.discontinuedReason) : null,
    createdAt: now, updatedAt: now,
  };
  assertCaseChecks(record);
  return record;
}

export function addDemoPatient(input: DemoPatientInput, caseInput: DemoCaseInput): string {
  const store = getDemoStore();
  const today = todayInClinicTimezone();
  assertPatientRules(input, today);

  const record: DemoPatientRecord = {
    id: `p-demo-${input.name.trim().toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-") || "patient"}-${nextId("x").slice(2)}`,
    clinicPatientNo: clean(input.clinicPatientNo), name: input.name.trim(), phone: clean(input.phone), altPhone: clean(input.altPhone),
    address: clean(input.address), dateOfBirth: clean(input.dateOfBirth), sex: clean(input.sex), guardianName: clean(input.guardianName),
    guardianRelation: clean(input.guardianRelation), guardianPhone: clean(input.guardianPhone), referredBy: clean(input.referredBy),
    status: "active", personId: nextId("person"), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
  // Same clinic, name, date of birth and contact number: one person.
  const contact = contactDigits(record, today);
  const match = contact === null ? undefined : [...store.patients].reverse().find((o) =>
    o.name.trim().toLowerCase() === record.name.toLowerCase() && o.dateOfBirth === record.dateOfBirth && contactDigits(o, today) === contact);
  if (match) record.personId = match.personId;

  assertPatientChecks(store, record);
  const c = buildCase(record.id, caseInput, today);
  store.patients.unshift(record);
  store.cases.push(c);
  store.careEvents.push(...newCareEvents(c, store.careEvents, today));
  commit(store);
  return record.id;
}

export function updateDemoPatient(patientId: string, changes: DemoPatientChanges, expectedUpdatedAt: string): void {
  const store = getDemoStore();
  const p = store.patients.find((x) => x.id === patientId);
  if (!p) throw new Error("patient_not_found");
  if (p.updatedAt !== expectedUpdatedAt) throw new Error("stale_patient");

  const next = { ...p };
  for (const [key, value] of Object.entries(changes)) {
    if (value !== undefined) (next as Record<string, unknown>)[key] = typeof value === "string" && key !== "status" && key !== "name" ? clean(value) : value;
  }
  assertPatientRules(next as PatientInput, todayInClinicTimezone());
  assertPatientChecks(store, next);
  next.name = next.name.trim();
  Object.assign(p, next, { updatedAt: new Date().toISOString() });
  commit(store);
}

export function saveDemoCase(caseId: string, changes: Partial<DemoCaseInput>, expectedUpdatedAt: string): void {
  const store = getDemoStore();
  const c = store.cases.find((x) => x.id === caseId);
  if (!c) throw new Error("case_not_found");
  if (c.updatedAt !== expectedUpdatedAt) throw new Error("stale_case");
  const today = todayInClinicTimezone();

  const merged: DemoCaseRecord = { ...c };
  for (const [key, value] of Object.entries(changes)) if (value !== undefined) (merged as unknown as Record<string, unknown>)[key] = value;
  const original = dentalFields(c);
  if ((merged.specialty ?? "orthodontics") !== original.specialty || (merged.treatment ?? "orthodontic_care") !== original.treatment) {
    throw new Error("treatment_immutable");
  }
  merged.teeth = [...(merged.teeth ?? [])];
  if (original.specialty !== "orthodontics") merged.applianceType = "none";
  if (!merged.applianceType.trim()) throw new Error("appliance_required");
  assertCaseChecks(merged);
  const closed = !isOpenPhase(merged.phase);
  if (merged.phase === "discontinued" && !clean(merged.discontinuedReason)) throw new Error("discontinued_reason_required");
  if (merged.phase === "retention" && !merged.debondDate) throw new Error("debond_required");
  merged.closedDate = closed ? merged.closedDate || iso(today) : null;
  if (merged.phase !== "discontinued") merged.discontinuedReason = null;
  merged.updatedAt = new Date().toISOString();

  Object.assign(c, merged);
  // As save_case: insert the events first, then skip the open ones when the case is now closed.
  store.careEvents.push(...newCareEvents(c, store.careEvents, today));
  if (closed) {
    for (const e of store.careEvents) if (e.caseId === c.id && !e.completedAt && !e.skippedReason) e.skippedReason = "case_closed";
  }
  commit(store);
}

export function openDemoCase(patientId: string, caseInput: DemoCaseInput): string {
  const store = getDemoStore();
  if (!store.patients.some((p) => p.id === patientId)) throw new Error("patient_not_found");
  const today = todayInClinicTimezone();
  const c = buildCase(patientId, caseInput, today);
  store.cases.push(c);
  store.careEvents.push(...newCareEvents(c, store.careEvents, today));
  commit(store);
  return c.id;
}

export function recordDemoVisit(caseId: string, v: DemoVisitInput, clientRequestId?: string): string {
  const store = getDemoStore();
  if (clientRequestId) {
    const seen = store.visits.find((x) => x.client_request_id === clientRequestId);
    if (seen && seen.case_id !== caseId) throw new Error("visit_case_mismatch");
    if (seen) return seen.id;
  }
  const c = store.cases.find((x) => x.id === caseId);
  if (!c) throw new Error("case_not_found");
  if (!isOpenPhase(c.phase)) throw new Error("case_closed");
  const ortho = (c.specialty ?? "orthodontics") === "orthodontics";
  const allowed = ortho
    ? ["consultation", "records", "start", "adjustment", "aligner_check", "emergency", "debond", "retainer_check"]
    : ["consultation", "start", "procedure", "review", "emergency"];
  const orthoFields = clean(v.upperWire) || clean(v.lowerWire) || clean(v.elastics)
    || v.bracketsRebonded?.length || v.alignerTray != null || v.traysGivenThrough != null;
  if (!allowed.includes(v.visitType) || (!ortho && orthoFields)) throw new Error("invalid_visit_type");

  const today = todayInClinicTimezone();
  const visitDate = v.visitDate || iso(today);
  const next = v.nextVisitDate || null;
  const phase = phaseAfterVisit(c.phase, v.visitType);
  if (nextVisitRequired(phase) && !next) throw new Error("next_visit_required");

  if (phase !== c.phase) {
    c.phase = phase;
    if (v.visitType === "start") c.startDate ??= visitDate;
    if (v.visitType === "debond") c.debondDate = visitDate;
    c.updatedAt = new Date().toISOString();
    store.careEvents.push(...newCareEvents(c, store.careEvents, today));
  }

  if (v.visitType === "retainer_check") {
    const due = store.careEvents
      .filter((e) => e.caseId === c.id && e.templateItemId.startsWith("retention_") && !e.completedAt && !e.skippedReason && e.dueFrom <= visitDate)
      .sort((a, b) => a.dueFrom.localeCompare(b.dueFrom))[0];
    if (due) due.completedAt = `${visitDate}T05:00:00.000Z`;
  }

  const id = nextId("v");
  store.visits.push({
    id, patient_id: c.patientId, case_id: c.id, visit_date: visitDate, visit_type: v.visitType,
    upper_wire: clean(v.upperWire), lower_wire: clean(v.lowerWire), elastics: clean(v.elastics),
    brackets_rebonded: v.bracketsRebonded ?? [], aligner_tray: v.alignerTray ?? null, trays_given_through: v.traysGivenThrough ?? null,
    oral_hygiene: v.oralHygiene ?? null, compliance: v.compliance ?? null, notes: clean(v.notes), next_visit_date: next,
    created_at: new Date().toISOString(), ...(clientRequestId ? { client_request_id: clientRequestId } : {}),
  });
  commit(store);
  return id;
}

/** `value` is the completion date; null undoes it. Unknown ids are ignored. */
export function markDemoCareEventDone(careEventId: string, value: string | null): void {
  const store = getDemoStore();
  const e = store.careEvents.find((x) => x.id === careEventId);
  if (!e) return;
  // timestamptz column: a bare date becomes a clinic-morning ISO timestamp.
  e.completedAt = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T05:00:00.000Z` : value;
  commit(store);
}

// ---------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------

export function logDemoBatchContacts(
  patientIds: string[],
  outcome: ContactOutcome,
  notes?: string,
  channel: "call" | "whatsapp" = "call"
): { error: string | null; loggedCount: number; skippedCount: number } {
  const store = getDemoStore();
  let loggedCount = 0;
  let skippedCount = 0;

  for (const pid of patientIds) {
    const patient = store.patients.find((p) => p.id === pid);
    if (!patient || patient.status !== "active") {
      skippedCount++;
      continue;
    }
    loggedCount++;
    (store.contacts[pid] ??= []).unshift({
      id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      channel,
      outcome,
      notes: notes || "Logged via Batch Follow-up",
      created_at: new Date().toISOString(),
    });
  }

  commit(store);
  return { error: null, loggedCount, skippedCount };
}

export function logDemoContact(
  patientId: string,
  channel: "call" | "whatsapp",
  outcome: ContactOutcome,
  notes?: string,
  clientRequestId?: string
): void {
  const store = getDemoStore();
  if (clientRequestId && (store.contacts[patientId] ?? []).some((x) => x.client_request_id === clientRequestId)) return;
  (store.contacts[patientId] ??= []).unshift({
    id: `c-${Date.now().toString(36)}`,
    channel,
    outcome,
    notes: notes || null,
    created_at: new Date().toISOString(),
    ...(clientRequestId ? { client_request_id: clientRequestId } : {}),
  });
  commit(store);
}

export function getDemoContacts() {
  const store = getDemoStore();
  return store.patients.flatMap((patient) =>
    patientContacts(store, patient.id).map((contact) => ({
      patientId: patient.id,
      channel: contact.channel,
      outcome: contact.outcome,
      createdAt: contact.created_at,
      notes: contact.notes ?? undefined,
    })),
  ).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Manual contact attempts in the last 30 days (IST); automated reminders are not attempts. */
export function getDemoContactStats(): { reached: number; total: number; successRate: number } {
  const since = Date.parse(`${iso(shift(todayInClinicTimezone(), -30))}T00:00:00+05:30`);
  const contacts = getDemoContacts().filter((contact) => isManualContact(contact.outcome) && Date.parse(contact.createdAt) >= since);
  const reached = contacts.filter((contact) => contact.outcome === "reached" || contact.outcome === "will_visit").length;
  const total = contacts.length;
  return { reached, total, successRate: total > 0 ? Math.round((reached / total) * 100) : 0 };
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

export function getDemoDocuments(docType?: string, search?: string) {
  const store = getDemoStore();
  const q = search?.trim().toLowerCase();
  return (store.documents ?? [])
    .filter((d) => {
      if (docType && d.doc_type !== docType) return false;
      if (q) {
        const text = (d.ocr_text ?? "").toLowerCase();
        const type = (d.doc_type ?? "").toLowerCase();
        const src = (d.source ?? "").toLowerCase();
        if (!text.includes(q) && !type.includes(q) && !src.includes(q)) return false;
      }
      return true;
    })
    .map((d) => {
      const patient = d.patient_id ? store.patients.find((p) => p.id === d.patient_id) : null;
      return {
        ...d,
        patients: patient ? { name: patient.name } : null,
      };
    });
}

export function addDemoDocument(data: {
  clinicId?: string;
  folder?: string;
  docType?: string;
  docDate?: string | null;
  source?: string;
  storagePath?: string;
  dataUrl?: string | null;
  ocrText?: string | null;
  ocrStatus?: "pending" | "done" | "failed" | "skipped";
  patientId?: string | null;
}): DemoDocumentRecord {
  const store = getDemoStore();
  if (!store.documents) store.documents = [];
  const id = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const doc: DemoDocumentRecord = {
    id,
    clinic_id: data.clinicId ?? "demo-clinic-id",
    doc_type: data.docType ?? "other",
    doc_date: data.docDate || null,
    source: data.source ?? "camera",
    storage_path: data.storagePath ?? `demo/${data.folder ?? "inbox"}/${id}.${data.source === "pdf" ? "pdf" : "jpg"}`,
    ocr_status: data.ocrStatus ?? (data.ocrText ? "done" : "skipped"),
    ocr_text: data.ocrText || null,
    created_at: new Date().toISOString(),
    patient_id: data.patientId ?? null,
    data_url: data.dataUrl || null,
  };
  store.documents.unshift(doc);
  commit(store);
  return doc;
}

export function updateDemoDocumentOcr(
  documentId: string,
  ocr: { status: "done" | "failed"; text?: string | null; engine?: string | null; coverage?: import("./ocrPages").PageCoverage },
): boolean {
  const store = getDemoStore();
  const doc = store.documents?.find((d) => d.id === documentId);
  if (!doc) return false;
  doc.ocr_status = ocr.status;
  doc.ocr_text = ocr.text || null;
  doc.ocr_engine = ocr.engine ?? null;
  doc.ocr_pages = ocr.coverage ?? null;
  commit(store);
  return true;
}

export function assignDemoDocument(
  documentId: string,
  patientId: string,
  docType?: string,
  docDate?: string | null,
  careEventId?: string | null
): boolean {
  const store = getDemoStore();
  const doc = store.documents?.find((d) => d.id === documentId);
  if (!doc) return false;

  doc.patient_id = patientId;
  if (docType) doc.doc_type = docType;
  if (docDate) doc.doc_date = docDate;
  if (careEventId) {
    const e = store.careEvents.find((x) => x.id === careEventId);
    if (e) e.completedAt = new Date().toISOString();
  }
  commit(store);
  return true;
}

export function deleteDemoDocument(documentId: string): { patientId: string | null; docType: string } | null {
  const store = getDemoStore();
  if (!store.documents) return null;
  const idx = store.documents.findIndex((d) => d.id === documentId);
  if (idx === -1) return null;

  const [removed] = store.documents.splice(idx, 1);
  commit(store);
  return { patientId: removed.patient_id ?? null, docType: removed.doc_type };
}
