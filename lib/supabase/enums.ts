/**
 * String-literal unions that the DB enforces via CHECK constraints or view
 * CASE expressions but that `supabase gen types` can't infer (it types
 * those columns as plain `string`). Keep in sync with
 * supabase/migrations/*.sql by hand.
 */

// Task 9 narrows CareEventKind to "visit" | "records".
export type CareEventKind = "scan" | "test" | "injection" | "visit" | "records";
export type { CasePhase } from "@/lib/ortho";
// Task 9 narrows PatientStatus to active/transferred/closed.
export type PatientStatus = "active" | "delivered" | "transferred" | "loss" | "closed";
export type DocType = "report" | "scan" | "prescription" | "case_paper" | "register_page" | "other";
export type DocSource = "whatsapp" | "pdf" | "paper" | "camera";
export type ContactChannel = "call" | "whatsapp";
export type ContactOutcome = "reached" | "no_answer" | "wrong_number" | "will_visit" | "refused" | "automated_reminder";
export type ManualContactOutcome = Exclude<ContactOutcome, "automated_reminder">;
export type StaffRole = "doctor" | "staff";
export type CareEventStatus = "done" | "skipped" | "upcoming" | "due" | "overdue";
export type FollowUpRisk = "on_track" | "at_risk" | "lost";
