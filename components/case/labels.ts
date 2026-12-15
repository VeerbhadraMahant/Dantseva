import type { Translator } from "@/lib/i18n/translate-client";
import type { MessageKey } from "@/lib/i18n/messages";
import { daysBetween, parseLocalDate } from "@/lib/format";
import type { CasePhase } from "@/lib/ortho";
import type { Tone } from "@/components/ui";

const PHASE_KEYS: Record<CasePhase, MessageKey> = {
  consultation: "patientDetail.phase.consultation",
  records: "patientDetail.phase.records",
  awaiting_start: "patientDetail.phase.awaiting_start",
  active: "patientDetail.phase.active",
  retention: "patientDetail.phase.retention",
  completed: "patientDetail.phase.completed",
  discontinued: "patientDetail.phase.discontinued",
};
export const phaseLabel = (phase: CasePhase, t: Translator) => t(PHASE_KEYS[phase]);

const APPLIANCE_KEYS: Record<string, MessageKey> = {
  metal_braces: "patientDetail.appliance.metal_braces",
  ceramic_braces: "patientDetail.appliance.ceramic_braces",
  self_ligating: "patientDetail.appliance.self_ligating",
  lingual: "patientDetail.appliance.lingual",
  clear_aligners: "patientDetail.appliance.clear_aligners",
  functional_removable: "patientDetail.appliance.functional_removable",
  expander: "patientDetail.appliance.expander",
};
/** Known codes are translated; a clinic-added appliance shows as typed. */
export const applianceLabel = (code: string, t: Translator) => (APPLIANCE_KEYS[code] ? t(APPLIANCE_KEYS[code]) : code);

const VISIT_TYPE_KEYS: Record<string, MessageKey> = {
  consultation: "visits.type.consultation",
  records: "visits.type.records",
  start: "visits.type.start",
  procedure: "visits.type.procedure",
  review: "visits.type.review",
  adjustment: "visits.type.adjustment",
  aligner_check: "visits.type.aligner_check",
  emergency: "visits.type.emergency",
  debond: "visits.type.debond",
  retainer_check: "visits.type.retainer_check",
};
export const visitTypeLabel = (type: string, t: Translator) => (VISIT_TYPE_KEYS[type] ? t(VISIT_TYPE_KEYS[type]) : type);

const RATING_KEYS: Record<string, MessageKey> = {
  good: "visits.rating.good",
  fair: "visits.rating.fair",
  poor: "visits.rating.poor",
};
export const ratingLabel = (rating: string, t: Translator) => (RATING_KEYS[rating] ? t(RATING_KEYS[rating]) : rating);

const ANGLE_KEYS: Record<string, MessageKey> = {
  I: "patientDetail.angle.I",
  II_1: "patientDetail.angle.II_1",
  II_2: "patientDetail.angle.II_2",
  III: "patientDetail.angle.III",
};
export const angleLabel = (code: string, t: Translator) => (ANGLE_KEYS[code] ? t(ANGLE_KEYS[code]) : code);

const PROBLEM_KEYS: Record<string, MessageKey> = {
  crowding: "patientDetail.problem.crowding",
  spacing: "patientDetail.problem.spacing",
  crossbite: "patientDetail.problem.crossbite",
  open_bite: "patientDetail.problem.open_bite",
  deep_bite: "patientDetail.problem.deep_bite",
  overjet: "patientDetail.problem.overjet",
  impacted: "patientDetail.problem.impacted",
  other: "patientDetail.problem.other",
};
export const PROBLEM_CODES = Object.keys(PROBLEM_KEYS);
export const problemLabel = (code: string, t: Translator) => (PROBLEM_KEYS[code] ? t(PROBLEM_KEYS[code]) : code);

const RETAINER_KEYS: Record<string, MessageKey> = {
  fixed: "patientDetail.retainer.fixed",
  clear: "patientDetail.retainer.clear",
  hawley: "patientDetail.retainer.hawley",
  none: "patientDetail.retainer.none",
};
export const RETAINER_CODES = Object.keys(RETAINER_KEYS);
export const retainerLabel = (code: string, t: Translator) => (RETAINER_KEYS[code] ? t(RETAINER_KEYS[code]) : code);

/** Default schedule items by name; clinic-added items show as written. */
export function eventName(name: string, t: Translator): string {
  const n = name.trim();
  if (/^progress records/i.test(n)) return t("patientDetail.event.progress");
  if (/^final records/i.test(n)) return t("patientDetail.event.final");
  const retainer = n.match(/^retainer check,\s*(\d+)\s*months?/i);
  if (retainer) return t("patientDetail.event.retainer", { span: t("common.unit.month", { count: Number(retainer[1]) }) });
  return name;
}

export const EVENT_TONE: Record<string, Tone> = { done: "ok", skipped: "neutral", upcoming: "neutral", due: "warning", overdue: "critical" };

/** "3 days" under two weeks, "6 weeks" beyond. */
export function spanLabel(days: number, t: Translator): string {
  const d = Math.abs(days);
  return d < 14 ? t("common.unit.day", { count: d }) : t("common.unit.week", { count: Math.round(d / 7) });
}

/** "today", "in 6 weeks", "3 days overdue" for a date against today. */
export function whenLabel(iso: string, today: Date, t: Translator): string {
  const days = daysBetween(today, parseLocalDate(iso));
  if (days === 0) return t("patientDetail.next.today");
  return days > 0 ? t("patientDetail.next.in", { span: spanLabel(days, t) }) : t("patientDetail.next.overdue", { span: spanLabel(days, t) });
}

/** Whole months between two dates, at least 0. */
export function monthsBetween(fromIso: string, to: Date): number {
  return Math.max(0, Math.floor(daysBetween(parseLocalDate(fromIso), to) / 30.44));
}
