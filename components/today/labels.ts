import { KNOWN_APPLIANCES, type CasePhase } from "@/lib/ortho";
import { dentalLabel, treatmentLabel } from "@/lib/dental";
import type { CaseRow, LatestVisit } from "@/lib/snapshot";
import { eventName } from "@/components/case/labels";
import type { CaseDetails } from "./types";
import type { Translator } from "@/lib/i18n/translate-client";

/** Clinic-added appliances have no translation: they show as typed. */
export function applianceLabel(code: string, t: Translator): string {
  return (KNOWN_APPLIANCES as readonly string[]).includes(code)
    ? t(`today.appliance.${code as (typeof KNOWN_APPLIANCES)[number]}`)
    : code;
}

export const phaseLabel = (phase: CasePhase, t: Translator): string => t(`today.phase.${phase}`);

export function caseDetails(c: CaseRow, v: LatestVisit | null): CaseDetails {
  const ortho = (c.specialty ?? "orthodontics") === "orthodontics";
  return {
    caseId: c.id,
    specialty: c.specialty,
    treatment: c.treatment,
    teeth: c.teeth,
    phase: c.phase,
    appliance: ortho ? c.applianceType : null,
    wire: ortho ? v?.upperWire ?? v?.lowerWire ?? null : null,
    tray: ortho && c.applianceType === "clear_aligners" && v?.alignerTray != null
      ? { reached: v.alignerTray, total: c.alignerTotalTrays } : null,
  };
}

export function reminderItem(c: { treatment?: string }, event: string | undefined, t: Translator) {
  if (event) return eventName(event, t);
  return c.treatment ? treatmentLabel(c.treatment, t) : undefined;
}

export function caseLine(c: CaseDetails, t: Translator): string {
  const detail = c.tray
    ? c.tray.total ? t("today.row.tray", { n: c.tray.reached, total: c.tray.total }) : t("today.row.trayOnly", { n: c.tray.reached })
    : c.wire;
  const appliance = c.appliance && applianceLabel(c.appliance, t);
  return [dentalLabel(c, t), appliance, detail, c.phase && phaseLabel(c.phase, t)].filter(Boolean).join(" · ");
}
