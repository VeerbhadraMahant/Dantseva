import type { ReactNode } from "react";
import type { CaseData } from "@/app/(app)/patients/[id]/data";
import type { Translator } from "@/lib/i18n/translate-client";
import type { Locale } from "@/lib/i18n/config";
import { ReportToolbar } from "@/components/case/ReportToolbar";
import { dentalLabel } from "@/lib/dental";
import { formatDate } from "@/lib/format";
import { careStatusLabel, followUpRiskLabel } from "@/lib/clinicalLabels";
import { monthsBetween, applianceLabel, eventName, phaseLabel, problemLabel, retainerLabel, visitTypeLabel, angleLabel } from "@/components/case/labels";
import { Tag } from "@/components/ui";
import { ageOn, contactPhone, type CasePhase } from "@/lib/ortho";

interface ReportProps extends Pick<CaseData, "patient" | "cases"> {
  today: Date;
  clinicName?: string;
  isDemo: boolean;
  selectedId?: string;
  locale: Locale;
  t: Translator;
}

const RISK_TONE: Record<string, "ok" | "warning" | "critical"> = { on_track: "ok", at_risk: "warning", lost: "critical" };

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function OnePagePatientReport({ patient, cases, today, clinicName, isDemo, selectedId, locale, t }: ReportProps) {
  const d = (iso: string | null) => formatDate(iso, locale);
  const dash = t("patientDetail.fact.notRecorded");
  const clinic = clinicName || t("reports.case.defaultClinic");
  const age = ageOn(patient.date_of_birth, today);
  const contact = contactPhone({ phone: patient.phone, guardianPhone: patient.guardian_phone, dateOfBirth: patient.date_of_birth }, today);
  const grid =
    "clinical-print-grid grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 [&_dt]:text-[13px] [&_dt]:text-[var(--color-charcoal)] [&_dd]:font-semibold";

  return (
    <div className="min-h-screen bg-[var(--color-surface-1)] px-3 py-6 text-[var(--color-foreground)] sm:px-6 print:min-h-0 print:bg-white print:p-0">
      <ReportToolbar backHref={`/patients/${patient.id}${selectedId ? `?case=${selectedId}` : ""}`} />
      <article className="clinical-print-summary mx-auto max-w-4xl rounded-2xl border border-[var(--color-border)] bg-white p-6 text-[14px] sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0">
        {isDemo && (
          <p className="mb-3 rounded-lg bg-[var(--color-surface-1)] px-3 py-2 text-[13px] font-medium">{t("reports.case.demo")}</p>
        )}
        <header>
          <h1 className="text-[22px] font-semibold">{t("reports.case.heading")}</h1>
          <p className="text-[13px] text-[var(--color-charcoal)]">{t("reports.case.subtitle", { clinic })}</p>
        </header>

        <section className="py-3">
          <h2 className="text-[15px]">{t("reports.case.patient")}</h2>
          <dl className={grid}>
            <Row label={t("reports.case.patient")}>{patient.name}</Row>
            <Row label={t("reports.case.recordNo")}>{patient.clinic_patient_no || dash}</Row>
            <Row label={t("reports.case.age")}>{age !== null ? t("patientDetail.header.ageYears", { age }) : dash}</Row>
            <Row label={t("reports.case.contact")}>{contact || dash}</Row>
            {patient.guardian_name && <Row label={t("reports.case.guardian")}>{patient.guardian_name}</Row>}
          </dl>
        </section>

        {!cases.length && <section className="py-3"><p>{t("reports.case.noCase")}</p><p>{t("reports.case.noVisits")}</p></section>}
        {cases.map(({ record: c, followUp, visits, careEvents }) => {
          const ortho = (c.specialty ?? "orthodontics") === "orthodontics";
          const diagnosis = [
            ortho && c.angle_class && angleLabel(c.angle_class, t),
            ortho && c.problems.map((p) => problemLabel(p, t)).join(", "),
            c.problem_notes,
            c.plan_notes,
          ].filter(Boolean).join(" · ");
          return (
            <div key={c.id} className="border-t border-[var(--color-border-strong)] pt-3">
              <section className="pb-3">
                <h2 className="mb-2 text-[16px] font-semibold">{dentalLabel(c, t)}</h2>
                <dl className={grid}>
                  <Row label={t("reports.case.phase")}>{phaseLabel(c.phase as CasePhase, t)}</Row>
                  {ortho && <Row label={t("reports.case.appliance")}>{applianceLabel(c.appliance_type, t)}</Row>}
                  {c.consultation_date && <Row label={t("patientDetail.fact.consultation")}>{d(c.consultation_date)}</Row>}
                  <Row label={t("reports.case.started")}>{d(c.start_date)}</Row>
                  {followUp && c.start_date && (
                    <Row label={t("reports.case.timeInTreatment")}>{t("common.unit.month", { count: monthsBetween(c.start_date, today) })}</Row>
                  )}
                  {followUp && (
                    <>
                      <Row label={t("reports.case.recall")}>{t("common.unit.week", { count: c.recall_weeks })}</Row>
                      <Row label={t("reports.case.nextVisit")}>{followUp.nextVisitDate ? d(followUp.nextVisitDate) : t("reports.case.notBooked")}</Row>
                      {patient.status === "active" && (
                        <Row label={t("reports.case.followUp")}>
                          <Tag tone={RISK_TONE[followUp.risk]}>{followUpRiskLabel(followUp.risk, t)}</Tag>
                        </Row>
                      )}
                    </>
                  )}
                  {c.closed_date && <Row label={t("patientDetail.editor.closedDate")}>{d(c.closed_date)}</Row>}
                  {c.discontinued_reason && <Row label={t("patientDetail.editor.discontinuedReason")}>{c.discontinued_reason}</Row>}
                  {ortho && c.debond_date && <Row label={t("reports.case.debond")}>{d(c.debond_date)}</Row>}
                  {ortho && (c.retainer_upper || c.retainer_lower) && (
                    <Row label={t("reports.case.retainers")}>
                      {t("patientDetail.fact.retainersValue", {
                        upper: c.retainer_upper ? retainerLabel(c.retainer_upper, t) : "—",
                        lower: c.retainer_lower ? retainerLabel(c.retainer_lower, t) : "—",
                      })}
                    </Row>
                  )}
                  {diagnosis && <div className="col-span-full whitespace-pre-line break-words"><dt>{t("reports.case.diagnosis")}</dt><dd>{diagnosis}</dd></div>}
                </dl>
              </section>

              <section className="border-t border-[var(--color-border)] py-3">
                <h2 className="text-[15px]">{t("reports.case.history")}</h2>
                {visits.length === 0 ? (
                  <p>{t("reports.case.noVisits")}</p>
                ) : (
                  <table className="mt-1 w-full text-left text-[13px]">
                    <thead className="text-[var(--color-charcoal)]">
                      <tr>
                        <th className="py-1 pr-3 font-medium">{t("reports.case.thDate")}</th>
                        <th className="py-1 pr-3 font-medium">{t("reports.case.thType")}</th>
                        {ortho && <th className="py-1 pr-3 font-medium">{t("reports.case.thWires")}</th>}
                        <th className="py-1 font-medium">{t("reports.case.thNotes")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visits.map((v) => (
                        <tr key={v.id} className="border-t border-[var(--color-border)]/70 align-top">
                          <td className="num whitespace-nowrap py-1 pr-3">{d(v.visit_date)}</td>
                          <td className="py-1 pr-3">{visitTypeLabel(v.visit_type, t)}</td>
                          {ortho && <td className="num py-1 pr-3">
                            {v.aligner_tray !== null
                              ? t("patientDetail.fact.trayOnly", { tray: v.aligner_tray })
                              : v.upper_wire || v.lower_wire
                                ? t("patientDetail.fact.wiresValue", { upper: v.upper_wire || "—", lower: v.lower_wire || "—" })
                                : "—"}
                          </td>}
                          <td className="whitespace-pre-line break-words py-1">{v.notes || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
              {ortho && <section className="border-t border-[var(--color-border)] py-3">
                <h2 className="text-[15px]">{t("reports.case.schedule")}</h2>
                {careEvents.length === 0 ? (
                  <p>{t("reports.case.noSchedule")}</p>
                ) : (
                  <ul className="space-y-1">
                    {careEvents.map((e) => (
                      <li key={e.id} className="flex flex-wrap justify-between gap-x-4 text-[13px]">
                        <span>{eventName(e.name, t)}</span>
                        <span className="num text-[var(--color-charcoal)]">
                          {d(e.due_to)} · {careStatusLabel(e.status, t, e.skipped_reason)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>}
            </div>
          );
        })}

        <footer className="border-t border-[var(--color-border)] pt-3 text-[12px] text-[var(--color-charcoal)]">
          <p>{t("reports.case.review")}</p>
          <p>{t("reports.case.footer", { clinic, name: patient.name })}</p>
        </footer>
      </article>
    </div>
  );
}
