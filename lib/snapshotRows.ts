import type { RiskLevel } from "./risk";
import type { PatientRow } from "./snapshot";

const rank = { lost: 0, at_risk: 1, on_track: 2 };

interface TreatmentRisk {
  openCase: { id: string } | null;
  risk: RiskLevel;
  nextVisitDate: string | null;
}

/** Same order as patient_followup_risk. Keep the date, events and visit of the chosen case together. */
export function compareTreatmentRisk(a: TreatmentRisk, b: TreatmentRisk): number {
  return rank[a.risk] - rank[b.risk]
    || Number(!a.nextVisitDate) - Number(!b.nextVisitDate)
    || (a.nextVisitDate ?? "").localeCompare(b.nextVisitDate ?? "")
    || (a.openCase?.id ?? "").localeCompare(b.openCase?.id ?? "");
}

/** Preserve patient order while choosing a single representative treatment per patient. */
export function patientRows(caseRows: PatientRow[]): PatientRow[] {
  const selected = new Map<string, PatientRow>();
  for (const row of caseRows) {
    const current = selected.get(row.id);
    if (!current || compareTreatmentRisk(row, current) < 0) selected.set(row.id, row);
  }
  return [...selected.values()];
}
