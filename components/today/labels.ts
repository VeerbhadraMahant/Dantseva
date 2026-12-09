import { KNOWN_APPLIANCES, type CasePhase } from "@/lib/ortho";
import type { Translator } from "@/lib/i18n/translate-client";

/** Clinic-added appliances have no translation: they show as typed. */
export function applianceLabel(code: string, t: Translator): string {
  return (KNOWN_APPLIANCES as readonly string[]).includes(code)
    ? t(`today.appliance.${code as (typeof KNOWN_APPLIANCES)[number]}`)
    : code;
}

export const phaseLabel = (phase: CasePhase, t: Translator): string => t(`today.phase.${phase}`);

/** "Clear aligners · Tray 14 of 30 · Active" or "Metal braces · 16x22 NiTi · Active". */
export function caseLine(
  c: { appliance: string | null; phase: CasePhase | null; wire: string | null; tray: { reached: number; total: number | null } | null },
  t: Translator,
): string {
  const detail = c.tray
    ? c.tray.total ? t("today.row.tray", { n: c.tray.reached, total: c.tray.total }) : t("today.row.trayOnly", { n: c.tray.reached })
    : c.wire;
  return [c.appliance && applianceLabel(c.appliance, t), detail, c.phase && phaseLabel(c.phase, t)].filter(Boolean).join(" · ");
}
