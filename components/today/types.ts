// Serializable view model passed from the Today server page to its client widgets.
import type { CasePhase } from "@/lib/ortho";

export type SectionId = "dueToday" | "overdue" | "retentionDue" | "alignersOut" | "waiting";
export const SECTION_IDS: readonly SectionId[] = ["dueToday", "overdue", "retentionDue", "alignersOut", "waiting"];

export type RowStatus = "due" | "atRisk" | "lost" | "waiting";

/** Why the patient is on the list; rendered with t() in the client. */
export type RowReason =
  | { code: "dueToday" }
  | { code: "daysLate"; days: number }
  | { code: "noVisitBooked" }
  | { code: "unreachable"; count: number }
  | { code: "retention"; name: string }
  | { code: "lastTray" }
  | { code: "waiting"; weeks: number };

export interface WorklistRow extends CaseDetails {
  id: string;
  name: string;
  age: number | null;
  /** The number to call: guardian for minors (lib/ortho contactPhone). */
  phone: string | null;
  status: RowStatus;
  reason: RowReason;
}

export interface CaseDetails {
  caseId: string;
  specialty?: string;
  treatment?: string;
  teeth?: number[];
  phase: CasePhase | null;
  appliance: string | null;
  wire: string | null;
  tray: { reached: number; total: number | null } | null;
}

export type TodaySections = Record<SectionId, WorklistRow[]>;

/** Links built on the server from the clinic's message templates. */
export interface RowLinks {
  tel: string | null;
  whatsapp: string | null;
}
