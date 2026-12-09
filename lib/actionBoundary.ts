import { z } from "zod";
import type { MessageKey } from "@/lib/i18n/messages";
import { normalizeIndianPhone } from "@/lib/whatsapp";

/** Longest value kept for each patient text field; longer input is rejected, not cut. */
export const PATIENT_TEXT_MAX = {
  name: 120, phone: 20, altPhone: 20, address: 300, guardianName: 120, guardianRelation: 60,
  guardianPhone: 20, referredBy: 120, clinicPatientNo: 40,
} as const;

export const SEX_VALUES = ["male", "female", "other"] as const;

/** Field name to message key for patient text fields that are too long or a sex outside the allowed values. */
export function patientFieldErrors(values: Record<string, string | null | undefined>): Record<string, MessageKey> {
  const errors: Record<string, MessageKey> = {};
  for (const [key, max] of Object.entries(PATIENT_TEXT_MAX)) {
    if ((values[key]?.length ?? 0) > max) errors[key] = "patients.error.textLong";
  }
  if (values.sex && !(SEX_VALUES as readonly string[]).includes(values.sex)) errors.sex = "patients.error.sex";
  // WhatsApp links, calls and the bot's sibling match all depend on a 10-digit Indian number.
  for (const key of ["phone", "altPhone", "guardianPhone"] as const) {
    const v = values[key]?.trim();
    if (v && !errors[key] && !normalizeIndianPhone(v)) errors[key] = "patients.error.phoneInvalid";
  }
  return errors;
}

export const isUuid = (v: unknown): v is string => z.uuid().safeParse(v).success;

/** Marker the offline queue treats as transient whatever the display language. */
export const RETRYABLE_MARKER = "[retry]";
const NETWORK_FAILURE_RE = /fetch failed|failed to fetch|econnrefused|econnreset|enotfound|etimedout|timed? ?out|\b50[234]\b/i;

/** Network-type failures (no response, gateway errors, timeouts) as opposed to a rejected request. */
export function isNetworkFailure(err: unknown): boolean {
  const message = err instanceof Error ? err.message
    : typeof err === "object" && err && "message" in err ? String((err as { message: unknown }).message) : String(err ?? "");
  return NETWORK_FAILURE_RE.test(message);
}

/**
 * Logs the raw error where only the server sees it and returns the generic translated message.
 * The copy avoids the words the offline queue retries on (connection, timeout, unavailable).
 */
export function genericError(
  scope: string, err: unknown, t: (key: MessageKey) => string, key: MessageKey = "common.error.generic",
): string {
  console.error(`${scope}:`, err);
  return t(isNetworkFailure(err) ? "common.error.retryable" : key);
}
