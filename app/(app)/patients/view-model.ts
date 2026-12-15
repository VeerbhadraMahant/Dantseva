import { daysOverdue, type ClinicSnapshot } from "@/lib/snapshot";
import { ageOn, waitingToStart } from "@/lib/ortho";
import { parseLocalDate, relativeDays } from "@/lib/format";
import { makeTranslator } from "@/lib/i18n/translate";
import type { Locale } from "@/lib/i18n/config";
import { dentalLabel } from "@/lib/dental";
import { applianceLabel } from "@/components/today/labels";
import type { PatientListRow, PatientTreatment } from "@/components/PatientTable";

export function buildDirectory(snapshot: ClinicSnapshot, locale: Locale): PatientListRow[] {
  const { rows, caseRows, today: todayIso, clinic } = snapshot;
  const today = parseLocalDate(todayIso);
  const t = makeTranslator(locale);
  const byPatient = new Map<string, PatientTreatment[]>();
  for (const row of caseRows ?? rows) {
    const c = row.openCase;
    if (!c) continue;
    const cases = byPatient.get(row.id) ?? [];
    const specialty = c.specialty ?? "orthodontics";
    const appliance = specialty === "orthodontics" && c.applianceType ? applianceLabel(c.applianceType, t) : null;
    cases.push({
      id: c.id,
      specialty,
      label: [dentalLabel(c, t), appliance].filter(Boolean).join(" · "),
      phase: c.phase,
      nextVisit: row.nextVisitDate,
      nextVisitLabel: row.nextVisitDate ? relativeDays(row.nextVisitDate, today, locale) : "—",
      risk: row.risk,
      overdueCount: row.openEvents.filter((e) => e.status === "overdue").length,
      isOverdue: daysOverdue(row, today) !== null,
      isDue: row.nextVisitDate === todayIso || row.openEvents.some((e) => e.status === "due"),
      isWaiting: waitingToStart(c, today, clinic.waitingStartDays),
      createdAt: c.createdAt,
    });
    byPatient.set(row.id, cases);
  }
  return rows.map((row) => {
    const cases = byPatient.get(row.id) ?? [];
    cases.sort((a, b) => (a.nextVisit ?? "9999").localeCompare(b.nextVisit ?? "9999"));
    return {
      id: row.id,
      name: row.name,
      clinicNo: row.clinicPatientNo,
      age: ageOn(row.dateOfBirth, today),
      contact: row.contactPhone,
      cases,
      isNew: cases.some((c) => c.createdAt === todayIso),
    };
  });
}
