import type { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import type { CareEventStatus, ContactOutcome, FollowUpRisk } from "@/lib/supabase/enums";
import { clinicalReadUnavailable } from "@/lib/clinicalRead";
import { demoVisitsToRecords, getDemoPatientDetail } from "@/lib/demo-data";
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

export interface CaseData {
  patient: PatientRecord;
  /** Newest first. */
  cases: CaseRecord[];
  openCase: CaseRecord | null;
  careEvents: CareEventRecord[];
  /** Newest first, every case. */
  visits: VisitRecord[];
  risk: { risk: FollowUpRisk; next_visit_date: string | null };
  /** Demo store only; the page reads these from the database otherwise. */
  documents?: DocRecord[];
  contacts?: ContactRecord[];
}

/** null: no such patient. "unavailable": a read failed, so no clinical figure may be shown. */
export async function loadCaseData(
  id: string,
  supabase: Awaited<ReturnType<typeof createClient>> | null,
): Promise<CaseData | null | "unavailable"> {
  if (!supabase) {
    const demo = getDemoPatientDetail(id);
    if (!demo) return null;
    return {
      patient: demo.patient,
      cases: demo.cases,
      openCase: demo.openCase,
      careEvents: demo.careEvents as CareEventRecord[],
      visits: demoVisitsToRecords(demo.visits),
      risk: { risk: demo.risk.risk, next_visit_date: demo.risk.next_visit_date },
      documents: demo.documents as DocRecord[],
      contacts: demo.contacts as ContactRecord[],
    };
  }

  const [pRes, history, cRes, rRes] = await Promise.all([
    supabase.from("patients").select("*").eq("id", id).maybeSingle(),
    readPatientHistory(supabase, id),
    supabase.from("cases").select("*").eq("patient_id", id).order("created_at", { ascending: false }),
    supabase.from("patient_followup_risk").select("risk, next_visit_date").eq("patient_id", id).maybeSingle(),
  ]);
  if (!pRes.error && !pRes.data) return null;
  if (!history.data || !pRes.data || clinicalReadUnavailable([pRes, cRes, rRes], rRes.data?.risk)) return "unavailable";
  const cases = cRes.data ?? [];
  return {
    patient: pRes.data,
    cases,
    openCase: cases.find((c) => isOpenPhase(c.phase as CasePhase)) ?? null,
    careEvents: history.data.careEvents as CareEventRecord[],
    visits: history.data.visits,
    risk: { risk: rRes.data!.risk as FollowUpRisk, next_visit_date: rRes.data!.next_visit_date },
  };
}
