import { parseLocalDate, daysBetween } from "./format";

export type CasePhase =
  | "consultation" | "records" | "awaiting_start" | "active" | "retention" | "completed" | "discontinued";
export const OPEN_PHASES: readonly CasePhase[] = ["consultation", "records", "awaiting_start", "active", "retention"];
export const isOpenPhase = (p: CasePhase): boolean => OPEN_PHASES.includes(p);

export type VisitType =
  | "procedure" | "review"
  | "consultation" | "records" | "start" | "adjustment" | "aligner_check" | "emergency" | "debond" | "retainer_check";
export type Rating = "good" | "fair" | "poor";
export type RetainerType = "fixed" | "clear" | "hawley" | "none";
export type AngleClass = "I" | "II_1" | "II_2" | "III";
export type Problem =
  | "crowding" | "spacing" | "crossbite" | "open_bite" | "deep_bite" | "overjet" | "impacted" | "other";

export const KNOWN_APPLIANCES = [
  "metal_braces", "ceramic_braces", "self_ligating", "lingual", "clear_aligners", "functional_removable", "expander",
] as const;

export const DEFAULT_WIRES = [
  "0.012 NiTi", "0.014 NiTi", "0.016 NiTi", "0.018 NiTi", "16x22 NiTi", "17x25 NiTi", "19x25 NiTi",
  "16x22 SS", "17x25 SS", "19x25 SS", "17x25 TMA",
] as const;

/** Phases where the patient must have a next visit booked. */
export const NEXT_VISIT_PHASES: readonly CasePhase[] = ["records", "awaiting_start", "active"];
const WAITING_PHASES: readonly CasePhase[] = ["consultation", "records", "awaiting_start"];

/** Whole years on `today`; null without a (valid) date of birth. */
export function ageOn(dob: string | null, today: Date): number | null {
  if (!dob) return null;
  const d = parseLocalDate(dob);
  if (Number.isNaN(d.getTime())) return null;
  let age = today.getFullYear() - d.getFullYear();
  if (today.getMonth() < d.getMonth() || (today.getMonth() === d.getMonth() && today.getDate() < d.getDate())) age--;
  return age;
}

export function isMinor(dob: string | null, today: Date): boolean {
  const age = ageOn(dob, today);
  return age !== null && age < 18;
}

/** Minors: guardian phone first; everyone else: own phone first. */
export function contactPhone(
  p: { phone: string | null; guardianPhone: string | null; dateOfBirth: string | null },
  today: Date
): string | null {
  return isMinor(p.dateOfBirth, today) ? p.guardianPhone || p.phone || null : p.phone || p.guardianPhone || null;
}

export function defaultRecallWeeks(appliance: string): number {
  return appliance === "clear_aligners" ? 8 : 6;
}

export function nextVisitRequired(phaseAfterVisit: CasePhase): boolean {
  return NEXT_VISIT_PHASES.includes(phaseAfterVisit);
}

export function phaseAfterVisit(phase: CasePhase, visitType: VisitType): CasePhase {
  if (visitType === "start" && (phase === "consultation" || phase === "records" || phase === "awaiting_start")) return "active";
  if (visitType === "debond" && phase === "active") return "retention";
  if (visitType === "records" && phase === "consultation") return "records";
  return phase;
}

/** Tray reached at the last visit plus one per full tray-change period since. */
export function estimatedTray(
  input: { trayReached: number; visitDate: string; trayChangeDays: number },
  on: Date
): number {
  const days = Math.max(0, daysBetween(parseLocalDate(input.visitDate), on));
  return input.trayReached + Math.floor(days / input.trayChangeDays);
}

export function alignersRunningOut(input: {
  trayReached: number | null;
  trayChangeDays: number;
  lastVisitDate: string | null;
  traysInHand: number | null;
  nextVisitDate: string | null;
}): boolean {
  const { trayReached, lastVisitDate, traysInHand, nextVisitDate, trayChangeDays } = input;
  if (trayReached === null || !lastVisitDate || traysInHand === null || !nextVisitDate || trayChangeDays <= 0) return false;
  return (
    estimatedTray({ trayReached, visitDate: lastVisitDate, trayChangeDays }, parseLocalDate(nextVisitDate)) > traysInHand
  );
}

export function waitingToStart(
  c: { phase: CasePhase; startDate: string | null; consultationDate: string | null; createdAt: string },
  today: Date,
  days: number
): boolean {
  if (!WAITING_PHASES.includes(c.phase) || c.startDate) return false;
  return daysBetween(parseLocalDate(c.consultationDate ?? c.createdAt), today) > days;
}

export interface PatientInput {
  name: string;
  dateOfBirth: string | null;
  sex: string | null;
  phone: string | null;
  guardianName: string | null;
  guardianRelation: string | null;
  guardianPhone: string | null;
  referredBy: string | null;
  clinicPatientNo: string | null;
}

/** Values are i18n keys in the patients messages. Empty object when valid. */
export function validatePatientInput(input: PatientInput, today: Date): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) errors.name = "patients.error.name";
  const dob = input.dateOfBirth?.trim();
  if (dob) {
    const d = parseLocalDate(dob);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` !== dob) errors.dateOfBirth = "patients.error.dobInvalid";
    else if (daysBetween(d, today) < 0) errors.dateOfBirth = "patients.error.dobFuture";
  }
  if (!errors.dateOfBirth && isMinor(dob || null, today)) {
    if (!input.guardianName?.trim()) errors.guardianName = "patients.error.guardianName";
    if (!input.guardianPhone?.trim()) errors.guardianPhone = "patients.error.guardianPhone";
  }
  return errors;
}
