"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Printer, ShareNetwork, ArrowLeft } from "@phosphor-icons/react";
import { useLocale, useT } from "@/lib/i18n/provider";
import { formatDate } from "@/lib/format";
import { careStatusLabel, followUpRiskLabel } from "@/lib/clinicalLabels";
import { applianceLabel, eventName, phaseLabel, problemLabel, retainerLabel, visitTypeLabel, angleLabel } from "@/components/case/labels";
import { Tag } from "@/components/ui";
import type { CasePhase } from "@/lib/ortho";

export interface ReportVisit {
  visitDate: string;
  visitType: string;
  upperWire: string | null;
  lowerWire: string | null;
  alignerTray: number | null;
  notes: string | null;
}

export interface ReportCareEvent {
  name: string;
  status: string;
  skippedReason: string | null;
  dueFrom: string;
  dueTo: string;
}

export interface OnePagePatientReportProps {
  patient: {
    id: string;
    clinicPatientNo: string | null;
    name: string;
    age: number | null;
    contact: string | null;
    guardianName: string | null;
    risk: string;
    /** patients.status; the follow-up row is only meaningful while the patient is active. */
    status: string;
    clinicName?: string;
  };
  /** The open case, or the most recent one; null when the patient has none. */
  caseInfo: {
    phase: string;
    appliance: string;
    startDate: string | null;
    monthsInTreatment: number | null;
    recallWeeks: number;
    debondDate: string | null;
    retainerUpper: string | null;
    retainerLower: string | null;
    angleClass: string | null;
    problems: string[];
    planNotes: string | null;
  } | null;
  nextVisitDate: string | null;
  isDemo?: boolean;
  /** Newest first. */
  visits: ReportVisit[];
  careEvents: ReportCareEvent[];
}

const RISK_TONE: Record<string, "ok" | "warning" | "critical"> = { on_track: "ok", at_risk: "warning", lost: "critical" };

const VISIT_ROWS = 8;
const EVENT_ROWS = 8;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function OnePagePatientReport({ patient, caseInfo, nextVisitDate, isDemo = false, visits, careEvents }: OnePagePatientReportProps) {
  const t = useT();
  const locale = useLocale();
  const d = (iso: string | null | undefined) => (iso ? formatDate(iso, locale) : "—");
  const dash = t("patientDetail.fact.notRecorded");
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState(false);

  async function share() {
    try {
      setShareError(false);
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setShareError(true);
    }
  }

  const clinic = patient.clinicName || t("reports.case.defaultClinic");
  const shownVisits = visits.slice(0, VISIT_ROWS);
  const shownEvents = careEvents.slice(0, EVENT_ROWS);
  const action =
    "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors cursor-pointer";
  const grid =
    "clinical-print-grid grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3 [&_dt]:text-[13px] [&_dt]:text-[var(--color-charcoal)] [&_dd]:font-semibold";

  return (
    <div className="min-h-screen bg-[var(--color-surface-1)] px-3 py-6 text-[var(--color-foreground)] sm:px-6 print:min-h-0 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/patients/${patient.id}`}
          className="inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-[var(--color-primary)] hover:underline"
        >
          <ArrowLeft size={16} weight="bold" aria-hidden />
          {t("reports.case.back")}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={share} className={`${action} border border-[var(--color-border)] bg-[var(--color-background)]`}>
            <ShareNetwork size={16} aria-hidden />
            {copied ? t("reports.case.linkCopied") : t("reports.case.shareLink")}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className={`${action} bg-[var(--color-ds-cyan)] text-[var(--color-pc-ink)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-ds-cyan-hover)]`}
          >
            <Printer size={16} weight="bold" aria-hidden />
            {t("reports.case.print")}
          </button>
        </div>
      </div>
      {shareError && (
        <p role="alert" className="mx-auto mb-3 max-w-4xl text-[13px] print:hidden">
          {t("reports.case.copyFailed")}
        </p>
      )}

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
            <Row label={t("reports.case.recordNo")}>{patient.clinicPatientNo || dash}</Row>
            <Row label={t("reports.case.age")}>{patient.age !== null ? t("patientDetail.header.ageYears", { age: patient.age }) : dash}</Row>
            <Row label={t("reports.case.contact")}>{patient.contact || dash}</Row>
            {patient.guardianName && <Row label={t("reports.case.guardian")}>{patient.guardianName}</Row>}
            {patient.status === "active" && (
              <Row label={t("reports.case.followUp")}>
                <Tag tone={RISK_TONE[patient.risk] ?? "neutral"}>{followUpRiskLabel(patient.risk, t)}</Tag>
              </Row>
            )}
          </dl>
        </section>

        <section className="border-t border-[var(--color-border)] py-3">
          <h2 className="text-[15px]">{t("reports.case.case")}</h2>
          {caseInfo ? (
            <dl className={grid}>
              <Row label={t("reports.case.phase")}>{phaseLabel(caseInfo.phase as CasePhase, t)}</Row>
              <Row label={t("reports.case.appliance")}>{applianceLabel(caseInfo.appliance, t)}</Row>
              <Row label={t("reports.case.started")}>{d(caseInfo.startDate)}</Row>
              {caseInfo.monthsInTreatment !== null && (
                <Row label={t("reports.case.timeInTreatment")}>{t("common.unit.month", { count: caseInfo.monthsInTreatment })}</Row>
              )}
              <Row label={t("reports.case.recall")}>{t("common.unit.week", { count: caseInfo.recallWeeks })}</Row>
              <Row label={t("reports.case.nextVisit")}>{nextVisitDate ? d(nextVisitDate) : t("reports.case.notBooked")}</Row>
              {caseInfo.debondDate && <Row label={t("reports.case.debond")}>{d(caseInfo.debondDate)}</Row>}
              {(caseInfo.retainerUpper || caseInfo.retainerLower) && (
                <Row label={t("reports.case.retainers")}>
                  {t("patientDetail.fact.retainersValue", {
                    upper: caseInfo.retainerUpper ? retainerLabel(caseInfo.retainerUpper, t) : "—",
                    lower: caseInfo.retainerLower ? retainerLabel(caseInfo.retainerLower, t) : "—",
                  })}
                </Row>
              )}
              {(caseInfo.angleClass || caseInfo.problems.length > 0 || caseInfo.planNotes) && (
                <Row label={t("reports.case.diagnosis")}>
                  {[
                    caseInfo.angleClass ? angleLabel(caseInfo.angleClass, t) : null,
                    caseInfo.problems.map((p) => problemLabel(p, t)).join(", ") || null,
                    caseInfo.planNotes,
                  ].filter(Boolean).join(" · ")}
                </Row>
              )}
            </dl>
          ) : (
            <p>{t("reports.case.noCase")}</p>
          )}
        </section>

        <section className="border-t border-[var(--color-border)] py-3">
          <h2 className="text-[15px]">{t("reports.case.history")}</h2>
          {shownVisits.length === 0 ? (
            <p>{t("reports.case.noVisits")}</p>
          ) : (
            <table className="mt-1 w-full text-left text-[13px]">
              <thead className="text-[var(--color-charcoal)]">
                <tr>
                  <th className="py-1 pr-3 font-medium">{t("reports.case.thDate")}</th>
                  <th className="py-1 pr-3 font-medium">{t("reports.case.thType")}</th>
                  <th className="py-1 pr-3 font-medium">{t("reports.case.thWires")}</th>
                  <th className="py-1 font-medium">{t("reports.case.thNotes")}</th>
                </tr>
              </thead>
              <tbody>
                {shownVisits.map((v, i) => (
                  <tr key={i} className="border-t border-[var(--color-border)]/70 align-top">
                    <td className="num whitespace-nowrap py-1 pr-3">{d(v.visitDate)}</td>
                    <td className="py-1 pr-3">{visitTypeLabel(v.visitType, t)}</td>
                    <td className="num py-1 pr-3">
                      {v.alignerTray !== null
                        ? t("patientDetail.fact.trayOnly", { tray: v.alignerTray })
                        : v.upperWire || v.lowerWire
                          ? t("patientDetail.fact.wiresValue", { upper: v.upperWire || "—", lower: v.lowerWire || "—" })
                          : "—"}
                    </td>
                    <td className="py-1">{v.notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {visits.length > VISIT_ROWS && (
            <p className="mt-1 text-[13px] text-[var(--color-charcoal)]">
              {t("reports.case.earlierVisits", { count: visits.length - VISIT_ROWS })}
            </p>
          )}
        </section>

        <section className="border-t border-[var(--color-border)] py-3">
          <h2 className="text-[15px]">{t("reports.case.schedule")}</h2>
          {shownEvents.length === 0 ? (
            <p>{t("reports.case.noSchedule")}</p>
          ) : (
            <ul className="space-y-1">
              {shownEvents.map((e, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-x-4 text-[13px]">
                  <span>{eventName(e.name, t)}</span>
                  <span className="num text-[var(--color-charcoal)]">
                    {d(e.dueTo)} · {careStatusLabel(e.status, t, e.skippedReason)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="border-t border-[var(--color-border)] pt-3 text-[12px] text-[var(--color-charcoal)]">
          <p>{t("reports.case.review")}</p>
          <p>{t("reports.case.footer", { clinic, name: patient.name })}</p>
        </footer>
      </article>
    </div>
  );
}
