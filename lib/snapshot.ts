import "server-only";
import { CLINICAL_UNAVAILABLE, clinicalReadUnavailable } from "@/lib/clinicalRead";
import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { contactPhone, type CasePhase, type VisitType } from "@/lib/ortho";
import { todayInClinicTimezone, toISODate, WORKLIST_DAYS } from "@/lib/today";
import { parseLocalDate, daysBetween } from "@/lib/format";
import type { CareEventStatus, ContactChannel, ContactOutcome, FollowUpRisk, PatientStatus } from "@/lib/supabase/enums";
import type { RiskLevel } from "@/lib/risk";
import { isDemoActive } from "@/lib/auth";
import { getDemoSnapshot } from "@/lib/demo-data";
import { readAllPages } from "@/lib/paging";
import { patientRows } from "@/lib/snapshotRows";

export interface OpenEvent {
  id: string;
  name: string;
  kind: string;
  dueFrom: string;
  dueTo: string;
  status: Extract<CareEventStatus, "due" | "overdue" | "upcoming">;
}

export interface CaseRow {
  id: string;
  specialty?: string;
  treatment?: string;
  teeth?: number[];
  phase: CasePhase;
  applianceType: string;
  alignerTotalTrays: number | null;
  trayChangeDays: number;
  recallWeeks: number;
  consultationDate: string | null;
  startDate: string | null;
  debondDate: string | null;
  /** IST calendar date the case was created (what `waitingToStart` expects). */
  createdAt: string;
}

export interface LatestVisit {
  id: string;
  caseId: string;
  visitDate: string;
  visitType: VisitType;
  upperWire: string | null;
  lowerWire: string | null;
  alignerTray: number | null;
  traysGivenThrough: number | null;
  nextVisitDate: string | null;
}

export interface PatientRow {
  id: string;
  name: string;
  clinicPatientNo: string | null;
  dateOfBirth: string | null;
  sex: string | null;
  phone: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  /** The number to call: guardian for minors, own otherwise (lib/ortho contactPhone). */
  contactPhone: string | null;
  status: PatientStatus;
  openCase: CaseRow | null;
  /** Latest visit of the open case. */
  latestVisit: LatestVisit | null;
  risk: RiskLevel;
  /** Next visit date of the open case's latest visit. */
  nextVisitDate: string | null;
  noAnswerStreak: number;
  lastContact: { outcome: ContactOutcome; channel: ContactChannel; at: string } | null;
  /** Open case events that are due, overdue, or upcoming within the worklist window. */
  openEvents: OpenEvent[];
}

export interface ClinicSettings {
  name: string;
  riskAtRiskDays: number;
  riskLostDays: number;
  waitingStartDays: number;
  wireOptions: string[];
  applianceOptions: string[];
  disabledTreatments?: string[];
}

export interface ClinicSnapshot {
  clinic: ClinicSettings;
  /** One row per patient, represented by their highest-risk open treatment. */
  rows: PatientRow[];
  /** Worklists retain every open treatment and a fallback row for patients without one. */
  caseRows?: PatientRow[];
  /** Clinic (IST) date, YYYY-MM-DD. */
  today: string;
}

/** IST calendar date of a timestamp. */
const istDate = (stamp: string) => toISODate(todayInClinicTimezone(new Date(stamp)));

const VISIT_ID_CHUNK = 200;

/** Latest visit of each open case; case ids go in chunks so the request URL stays short. */
async function readLatestVisits(supabase: Awaited<ReturnType<typeof createClient>>, caseIds: string[]) {
  const rows = [];
  for (let i = 0; i < caseIds.length; i += VISIT_ID_CHUNK) {
    const chunk = caseIds.slice(i, i + VISIT_ID_CHUNK);
    rows.push(...await readAllPages((after, size) => {
      const query = supabase.from("latest_visits")
        .select("id, patient_id, case_id, visit_date, visit_type, upper_wire, lower_wire, aligner_tray, trays_given_through, next_visit_date")
        .in("case_id", chunk).order("case_id").limit(size);
      return after === null ? query : query.gt("case_id", after);
    }, (row) => row.case_id));
  }
  return rows;
}

/**
 * Fetch the worklist datasets in parallel and share them across the page.
 * RLS scopes every page of each dataset to the caller's clinic.
 */
export const getClinicSnapshot = cache(async (): Promise<ClinicSnapshot> => {
  const cookieStore = await cookies();
  if (isDemoActive(cookieStore)) return getDemoSnapshot();

  const supabase = await createClient();
  const today = todayInClinicTimezone();
  const weekEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + WORKLIST_DAYS - 1);

  const logRead = (dataset: string) => (error: unknown): never => { console.error(`snapshot: ${dataset} read failed`, error); throw error; };
  const casesRead = readAllPages((after, size) => {
      const query = supabase.from("cases")
        .select("id, patient_id, specialty, treatment, teeth, phase, appliance_type, aligner_total_trays, tray_change_days, recall_weeks, consultation_date, start_date, debond_date, created_at")
        .not("phase", "in", "(completed,discontinued)")
        .order("id").limit(size);
      return after === null ? query : query.gt("id", after);
    }, (row) => row.id).catch(logRead("cases"));
  const [clinic, patients, cases, events, risks, visits, contacts] = await Promise.all([
    (async () => {
      const { data, error } = await supabase.from("clinics")
        .select("name, risk_at_risk_days, risk_lost_days, waiting_start_days, wire_options, appliance_options, disabled_treatments")
        .single();
      if (error || !data) throw error ?? new Error("clinic missing");
      return data;
    })().catch(logRead("clinics")),
    readAllPages((after, size) => {
      const query = supabase.from("patients")
        .select("id, name, clinic_patient_no, date_of_birth, sex, phone, guardian_name, guardian_phone, status")
        .order("id").limit(size);
      return after === null ? query : query.gt("id", after);
    }, (row) => row.id).catch(logRead("patients")),
    casesRead,
    readAllPages((after, size) => {
      const query = supabase.from("care_event_status")
        .select("id, patient_id, case_id, name, kind, due_from, due_to, status")
        .or(`status.in.(due,overdue),and(status.eq.upcoming,due_to.lte.${toISODate(weekEnd)})`)
        .order("id").limit(size);
      return after === null ? query : query.gt("id", after);
    }, (row) => row.id).catch(logRead("care_event_status")),
    readAllPages((after, size) => {
      const query = supabase.from("case_followup_risk").select("row_id, patient_id, case_id, risk, next_visit_date, no_answer_streak")
        .order("row_id").limit(size);
      return after === null ? query : query.gt("row_id", after);
    }, (row) => row.row_id).catch(logRead("case_followup_risk")),
    casesRead.then((open) => readLatestVisits(supabase, open.map((c) => c.id))).catch(logRead("latest_visits")),
    readAllPages((after, size) => {
      const query = supabase.from("patient_contact_summary").select("patient_id, last_outcome, last_channel, last_contact_at")
        .order("patient_id").limit(size);
      return after === null ? query : query.gt("patient_id", after);
    }, (row) => row.patient_id).catch(logRead("patient_contact_summary")),
  ]).catch(() => { throw new Error(CLINICAL_UNAVAILABLE); });

  const patientBy = new Map(patients.map((p) => [p.id, p]));
  const contactBy = new Map(contacts.map((c) => [c.patient_id, c]));
  const caseBy = new Map(cases.map((c) => [c.id, c]));
  const visitBy = new Map(visits.map((v) => [v.case_id, v]));
  const eventsBy = new Map<string, OpenEvent[]>();
  events.sort((a, b) => (a.due_to ?? "").localeCompare(b.due_to ?? ""));
  for (const e of events) {
    if (!e.case_id || !e.id || caseBy.get(e.case_id)?.patient_id !== e.patient_id) continue;
    const list = eventsBy.get(e.case_id) ?? [];
    list.push({ id: e.id, name: e.name!, kind: e.kind!, dueFrom: e.due_from!, dueTo: e.due_to!, status: e.status as OpenEvent["status"] });
    eventsBy.set(e.case_id, list);
  }

  const caseRows = risks.map((risk): PatientRow => {
    const p = risk.patient_id && patientBy.get(risk.patient_id);
    const c = risk.case_id ? caseBy.get(risk.case_id) : null;
    if (!p || (risk.case_id && c?.patient_id !== p.id) || clinicalReadUnavailable([], risk.risk)) throw new Error(CLINICAL_UNAVAILABLE);
    const v = c ? visitBy.get(c.id) ?? null : null;
    if ((v && v.patient_id !== p.id) || (v?.next_visit_date ?? null) !== risk.next_visit_date) throw new Error(CLINICAL_UNAVAILABLE);
    const last = contactBy.get(p.id);
    return {
      id: p.id,
      name: p.name,
      clinicPatientNo: p.clinic_patient_no,
      dateOfBirth: p.date_of_birth,
      sex: p.sex,
      phone: p.phone,
      guardianName: p.guardian_name,
      guardianPhone: p.guardian_phone,
      contactPhone: contactPhone({ phone: p.phone, guardianPhone: p.guardian_phone, dateOfBirth: p.date_of_birth }, today),
      status: p.status as PatientStatus,
      openCase: c ? {
        id: c.id,
        specialty: c.specialty,
        treatment: c.treatment,
        teeth: c.teeth,
        phase: c.phase as CasePhase,
        applianceType: c.appliance_type,
        alignerTotalTrays: c.aligner_total_trays,
        trayChangeDays: c.tray_change_days,
        recallWeeks: c.recall_weeks,
        consultationDate: c.consultation_date,
        startDate: c.start_date,
        debondDate: c.debond_date,
        createdAt: istDate(c.created_at),
      } : null,
      latestVisit: v && {
        id: v.id!,
        caseId: v.case_id!,
        visitDate: v.visit_date!,
        visitType: v.visit_type as VisitType,
        upperWire: v.upper_wire,
        lowerWire: v.lower_wire,
        alignerTray: v.aligner_tray,
        traysGivenThrough: v.trays_given_through,
        nextVisitDate: v.next_visit_date,
      },
      risk: risk.risk as FollowUpRisk,
      nextVisitDate: risk.next_visit_date ?? null,
      noAnswerStreak: risk.no_answer_streak ?? 0,
      lastContact: last?.last_outcome && last.last_channel && last.last_contact_at
        ? { outcome: last.last_outcome as ContactOutcome, channel: last.last_channel as ContactChannel, at: last.last_contact_at }
        : null,
      openEvents: c ? eventsBy.get(c.id) ?? [] : [],
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
  const rows = patientRows(caseRows);
  // Fail closed when a concurrent change has left a patient or treatment without a risk row.
  if (rows.length !== patients.length || caseRows.filter((r) => r.openCase).length !== cases.length) {
    throw new Error(CLINICAL_UNAVAILABLE);
  }

  return {
    clinic: {
      name: clinic.name,
      riskAtRiskDays: clinic.risk_at_risk_days,
      riskLostDays: clinic.risk_lost_days,
      waitingStartDays: clinic.waiting_start_days,
      wireOptions: clinic.wire_options,
      applianceOptions: clinic.appliance_options,
      disabledTreatments: clinic.disabled_treatments,
    },
    rows,
    caseRows,
    today: toISODate(today),
  };
});

/** Days the oldest overdue item (next visit or scheduled event) is past due; null when nothing is overdue. */
export function daysOverdue(row: PatientRow, today: Date): number | null {
  const days = [
    ...(row.nextVisitDate ? [daysBetween(parseLocalDate(row.nextVisitDate), today)] : []),
    ...row.openEvents.filter((e) => e.status === "overdue").map((e) => daysBetween(parseLocalDate(e.dueTo), today)),
  ].filter((d) => d > 0);
  return days.length ? Math.max(...days) : null;
}

/**
 * Lower sorts first: lost, then at risk, then overdue scheduled items, then the rest.
 * Within a tier the oldest next visit comes first; a case with no next visit goes last.
 */
export function followUpPriority(row: PatientRow): number {
  const tier = row.risk === "lost" ? 0 : row.risk === "at_risk" ? 1 : row.openEvents.some((e) => e.status === "overdue") ? 2 : 3;
  const order = row.nextVisitDate ? parseLocalDate(row.nextVisitDate).getTime() / 1e13 : 0.99;
  return tier + order;
}
