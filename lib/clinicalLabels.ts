import type { Translator } from "@/lib/i18n/translate-client";
import type { MessageKey } from "@/lib/i18n/messages";

/**
 * Display helpers for clinical vocabulary shared across screens. All take the
 * translator from getT() (server) or useT() (client) and fall back to the raw
 * English text for values they do not know (e.g. custom schedule items).
 */

const STATUS_KEYS: Record<string, MessageKey> = {
  done: "clinical.status.done",
  skipped: "clinical.status.skipped",
  upcoming: "clinical.status.upcoming",
  due: "clinical.status.due",
  overdue: "clinical.status.overdue",
  missed: "clinical.status.missed",
};
/** Care-event status badge text ("due" reads "Due now"). */
export function careStatusLabel(status: string, t: Translator, skippedReason?: string | null): string {
  const key = STATUS_KEYS[status === "skipped" && skippedReason === "past_at_generation" ? "missed" : status];
  return key ? t(key) : status;
}

const RISK_KEYS: Record<string, MessageKey> = {
  on_track: "clinical.risk.on_track",
  at_risk: "clinical.risk.at_risk",
  lost: "clinical.risk.lost",
};
export function followUpRiskLabel(risk: string, t: Translator): string {
  const key = RISK_KEYS[risk];
  return key ? t(key) : risk;
}

const OUTCOME_KEYS: Record<string, MessageKey> = {
  reached: "clinical.outcome.reached",
  will_visit: "clinical.outcome.will_visit",
  no_answer: "clinical.outcome.no_answer",
  wrong_number: "clinical.outcome.wrong_number",
  refused: "clinical.outcome.refused",
  automated_reminder: "calls.batch.opt.automated",
};
export function contactOutcomeLabel(outcome: string, t: Translator): string {
  const key = OUTCOME_KEYS[outcome];
  return key ? t(key) : outcome;
}

const DOC_KEYS: Record<string, MessageKey> = {
  report: "clinical.docType.report",
  scan: "clinical.docType.scan",
  prescription: "clinical.docType.prescription",
  case_paper: "clinical.docType.case_paper",
  register_page: "clinical.docType.register_page",
  other: "clinical.docType.other",
};
export function documentTypeLabel(type: string, t: Translator): string {
  const key = DOC_KEYS[type];
  return key ? t(key) : type;
}
