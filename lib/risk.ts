/**
 * Mirrors the SQL logic in the `patient_followup_risk` view
 * (the 20260924231336 baseline schema migration in supabase/migrations). The database
 * view is the source of truth for what the app displays; this pure
 * function exists so the same rules can be unit tested and previewed
 * client-side without a round trip.
 */

import type { CasePhase } from "./ortho";

export type RiskLevel = "on_track" | "at_risk" | "lost";

export interface RiskInput {
  patientStatus: string;
  /** false when the patient has no open case */
  hasOpenCase: boolean;
  /** phase of the open case; null when unknown or none */
  phase: CasePhase | null;
  nextVisitDate: Date | null;
  hasOverdueCriticalEvent: boolean;
  /** count of no_answer/wrong_number outcomes among the last 2 contact_log rows */
  recentContactNoAnswerStreak: number;
  today: Date;
  riskAtRiskDays: number;
  riskLostDays: number;
}

function daysLate(dueDate: Date, today: Date): number {
  const dueUTC = Date.UTC(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((todayUTC - dueUTC) / (24 * 60 * 60 * 1000));
}

export function computeFollowUpRisk(input: RiskInput): RiskLevel {
  if (!input.hasOpenCase || input.patientStatus !== "active") return "on_track";

  const overdueVisitDays = input.nextVisitDate ? daysLate(input.nextVisitDate, input.today) : null;

  if (overdueVisitDays !== null && overdueVisitDays > input.riskLostDays) return "lost";
  if (input.hasOverdueCriticalEvent) return "at_risk";
  if (overdueVisitDays !== null && overdueVisitDays > input.riskAtRiskDays) return "at_risk";
  if (input.phase && ["records", "awaiting_start", "active"].includes(input.phase) && !input.nextVisitDate) return "at_risk";
  if (input.recentContactNoAnswerStreak >= 2) return "at_risk";

  return "on_track";
}
