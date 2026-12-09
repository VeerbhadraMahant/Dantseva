import { intlLocale } from "@/lib/i18n/intl";
import type { Locale } from "@/lib/i18n/config";

/** Today in India as a UTC-midnight Date, plus `days`. Format it with timeZone "UTC". */
export function istDay(days = 0): Date {
  const ist = new Date(Date.now() + 5.5 * 3600_000);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + days));
}

export function fmtDay(d: Date, locale: Locale, options: Intl.DateTimeFormatOptions): string {
  return d.toLocaleDateString(intlLocale(locale), { ...options, timeZone: "UTC" });
}
