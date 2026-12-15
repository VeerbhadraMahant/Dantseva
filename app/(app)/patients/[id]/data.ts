import type { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import type { CareEventStatus, ContactOutcome, FollowUpRisk } from "@/lib/supabase/enums";
import { clinicalReadUnavailable } from "@/lib/clinicalRead";
import { demoVisitsToRecords, getDemoPatientDetail, getDemoSnapshot } from "@/lib/demo-data";
import { compareTreatmentRisk } from "@/lib/snapshotRows";
import { readAllPages } from "@/lib/paging";
import { readPatientHistory } from "@/lib/patientHistory";
import { isOpenPhase, type CasePhase } from "@/lib/ortho";

type Tables = Database["public"]["Tables"];
export type PatientRecord = Tables["patients"]["Row"];
export type CaseRecord = Tables["cases"]["Row"];
export type VisitRecord = Tables["visits"]["Row"];

export interface CareEventRecord {
  id: string;
  case_id: string | null;
  name: string;
  kind: string;
  due_from: string;
  due_to: string;
  completed_at: string | null;
  skipped_reason: string | null;
  status: CareEventStatus;
}

export interface ContactRecord {
  id: string;
  channel: string;
  outcome: ContactOutcome;
  notes: string | null;
  created_at: string;
}

export interface DocRecord {
  id: string;
  doc_type: string;
  doc_date: string | null;
  storage_path: string;
  ocr_text?: string | null;
  ocr_pages?: unknown;
  ocr_reviewed_at?: string | null;
  created_at: string;
  /** Demo store only: inline image preview in place of a signed storage URL. */
  data_url?: string | null;
}

export interface CaseHistory {
  record: CaseRecord;
  /** Only open cases have follow-up data. */
  followUp: { risk: FollowUpRisk; nextVisitDate: string | null } | null;
  /** Newest first. */
  visits: VisitRecord[];
  careEvents: CareEventRecord[];
}

export interface CaseData {
  patient: PatientRecord;
  /** Newest first, including closed cases. */
  cases: CaseHistory[];
  /** Demo store only; the page reads these from the database otherwise. */
  documents?: DocRecord[];
  contacts?: ContactRecord[];
}

/** Keep a direct link scoped to its case. Without a link, match the worklist’s highest-priority treatment. */
export function selectCase(cases: CaseHistory[], requested?: string | string[]): CaseHistory | undefined {
  if (requested !== undefined) return cases.find(({ record }) => record.id === requested);
  const open = cases.flatMap((item) => item.followUp ? [{ ...item.followUp, openCase: item.record, item }] : []);
  return open.sort(compareTreatmentRisk)[0]?.item ?? cases[0];
}

type FollowUp = { case_id: string | null; risk: string | null; next_visit_date: string | null };

function groupHistory(
  patient: PatientRecord, cases: CaseRecord[], visits: VisitRecord[], events: CareEventRecord[], risks: FollowUp[],
): CaseData | "unavailable" {
  const byId = new Map<string, CaseHistory>();
  const byCase = new Map(risks.map((r) => [r.case_id, r]));
  for (const record of cases) {
    const open = isOpenPhase(record.phase as CasePhase);
    const row = byCase.get(record.id);
    if (open && clinicalReadUnavailable([], row?.risk)) return "unavailable";
    const followUp = open && row ? { risk: row.risk as FollowUpRisk, nextVisitDate: row.next_visit_date } : null;
    byId.set(record.id, { record, followUp, visits: [], careEvents: [] });
  }
  for (const v of visits) byId.get(v.case_id)?.visits.push(v);
  for (const e of events) if (e.case_id) byId.get(e.case_id)?.careEvents.push(e);
  return { patient, cases: Array.from(byId.values()) };
}

/** null: no such patient. "unavailable": a read failed, so no clinical figure may be shown. */
export async function loadCaseData(
  id: string,
  supabase: Awaited<ReturnType<typeof createClient>> | null,
): Promise<CaseData | null | "unavailable"> {
  if (!supabase) {
    const demo = getDemoPatientDetail(id);
    if (!demo) return null;
    const snapshot = getDemoSnapshot();
    const risks = (snapshot.caseRows ?? snapshot.rows).filter((r) => r.id === id).map((r) => ({
      case_id: r.openCase?.id ?? null, risk: r.risk, next_visit_date: r.nextVisitDate,
    }));
    const data = groupHistory(demo.patient, demo.cases, demoVisitsToRecords(demo.visits), demo.careEvents as CareEventRecord[], risks);
    if (data === "unavailable") return data;
    return { ...data, documents: demo.documents as DocRecord[], contacts: demo.contacts as ContactRecord[] };
  }

  try {
    const [pRes, history, cases, risks] = await Promise.all([
      supabase.from("patients").select("*").eq("id", id).maybeSingle(),
      readPatientHistory(supabase, id),
      readAllPages((after, size) => {
        const query = supabase.from("cases").select("*").eq("patient_id", id).order("id").limit(size);
        return after === null ? query : query.gt("id", after);
      }, (row) => row.id),
      readAllPages((after, size) => {
        const query = supabase.from("case_followup_risk").select("row_id, case_id, risk, next_visit_date")
          .eq("patient_id", id).order("row_id").limit(size);
        return after === null ? query : query.gt("row_id", after);
      }, (row) => row.row_id),
    ]);
    if (!pRes.error && !pRes.data) return null;
    if (pRes.error || !history.data || !pRes.data) return "unavailable";
    cases.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
    return groupHistory(pRes.data, cases, history.data.visits, history.data.careEvents as CareEventRecord[], risks);
  } catch {
    return "unavailable";
  }
}
