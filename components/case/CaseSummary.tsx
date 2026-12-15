import type { ReactNode } from "react";
import type { Translator } from "@/lib/i18n/translate-client";
import type { Locale } from "@/lib/i18n/config";
import { formatDate, formatShortDate } from "@/lib/format";
import { dentalLabel } from "@/lib/dental";
import { alignersRunningOut, isOpenPhase, NEXT_VISIT_PHASES, type CasePhase } from "@/lib/ortho";
import { Panel, Tag } from "@/components/ui";
import type { CaseRecord, VisitRecord } from "@/app/(app)/patients/[id]/data";
import {
  angleLabel, applianceLabel, monthsBetween, phaseLabel, problemLabel, retainerLabel, spanLabel, whenLabel,
} from "@/components/case/labels";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] font-medium text-[var(--color-charcoal)]">{label}</dt>
      <dd className="num mt-0.5 break-words text-[15px] font-semibold">{children}</dd>
    </div>
  );
}

/** The selected case, with its diagnosis and treatment plan. */
export function CaseSummary({ t, locale, today, c, latestVisit, nextVisitDate, editor }: {
  t: Translator;
  locale: Locale;
  today: Date;
  c: CaseRecord;
  latestVisit: VisitRecord | null;
  nextVisitDate: string | null;
  /** The edit control, a client component. */
  editor: ReactNode;
}) {
  const phase = c.phase as CasePhase;
  const open = isOpenPhase(phase);
  const ortho = (c.specialty ?? "orthodontics") === "orthodontics";
  const isAligner = ortho && c.appliance_type === "clear_aligners";
  const needsNextVisit = NEXT_VISIT_PHASES.includes(phase);
  const dash = t("patientDetail.fact.notRecorded");
  const running = isAligner && alignersRunningOut({
    trayReached: latestVisit?.aligner_tray ?? null,
    trayChangeDays: c.tray_change_days,
    lastVisitDate: latestVisit?.visit_date ?? null,
    traysInHand: latestVisit?.trays_given_through ?? c.aligner_total_trays,
    nextVisitDate,
  });
  const upper = latestVisit?.upper_wire;
  const lower = latestVisit?.lower_wire;
  const tray = latestVisit?.aligner_tray;
  const diagnosis = c.problem_notes || c.plan_notes || (ortho && (
    c.angle_class || c.overjet_mm != null || c.overbite_mm != null || c.estimated_months != null ||
    c.problems.length > 0 || c.extractions.length > 0
  ));

  return (
    <Panel title={t(open ? "patientDetail.case.title" : "patientDetail.next.closed")}>
      <div className="space-y-5 px-4 pb-5 pt-2 md:px-5">
        <p className="text-[16px] font-semibold">{dentalLabel(c, t)}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="inline-flex min-h-12 items-center rounded-full bg-[var(--color-ds-mist)] px-5 text-[20px] font-semibold">
            {phaseLabel(phase, t)}
          </span>
          {!open ? (
            c.closed_date && <p className="text-[15px] font-medium">{t("patientDetail.editor.closedDate")} · {formatDate(c.closed_date, locale)}</p>
          ) : nextVisitDate ? (
            <p className="text-[15px] font-medium">
              {t("patientDetail.next.booked", { date: formatShortDate(nextVisitDate, locale), when: whenLabel(nextVisitDate, today, t) })}
            </p>
          ) : phase === "retention" ? (
            <p className="text-[15px] font-medium">{t("patientDetail.next.retention")}</p>
          ) : needsNextVisit ? (
            <Tag tone="warning">{t("patientDetail.next.none")}</Tag>
          ) : (
            <p className="text-[15px] font-medium">{t("patientDetail.next.none")}</p>
          )}
          {running && <Tag tone="warning">{t("patientDetail.alert.alignersRunningOut")}</Tag>}
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
          {ortho && <Fact label={t("patientDetail.fact.appliance")}>{applianceLabel(c.appliance_type, t)}</Fact>}
          {isAligner ? (
            <Fact label={t("patientDetail.fact.tray")}>
              {tray == null ? dash : c.aligner_total_trays
                ? t("patientDetail.fact.trayValue", { tray, total: c.aligner_total_trays })
                : t("patientDetail.fact.trayOnly", { tray })}
            </Fact>
          ) : !ortho || phase === "retention" ? null : (
            <Fact label={t("patientDetail.fact.wires")}>
              {upper || lower ? t("patientDetail.fact.wiresValue", { upper: upper || "—", lower: lower || "—" }) : dash}
            </Fact>
          )}
          {c.start_date ? (
            <Fact label={t("patientDetail.fact.started")}>
              {formatDate(c.start_date, locale)}
              {open && <span className="block text-[12px] font-medium text-[var(--color-charcoal)]">
                {t("patientDetail.fact.inTreatment", { span: t("common.unit.month", { count: monthsBetween(c.start_date, today) }) })}
              </span>}
            </Fact>
          ) : (
            <Fact label={t("patientDetail.fact.started")}>{t("patientDetail.fact.notStarted")}</Fact>
          )}
          {open && <Fact label={t("patientDetail.fact.recall")}>
            {t("patientDetail.fact.recallValue", { span: spanLabel(c.recall_weeks * 7, t) })}
          </Fact>}
          {!c.start_date && c.consultation_date && (
            <Fact label={t("patientDetail.fact.consultation")}>{formatDate(c.consultation_date, locale)}</Fact>
          )}
          {ortho && c.debond_date && <Fact label={t("patientDetail.fact.debond")}>{formatDate(c.debond_date, locale)}</Fact>}
          {ortho && phase === "retention" && (
            <Fact label={t("patientDetail.fact.retainers")}>
              {c.retainer_upper || c.retainer_lower
                ? t("patientDetail.fact.retainersValue", {
                    upper: c.retainer_upper ? retainerLabel(c.retainer_upper, t) : "—",
                    lower: c.retainer_lower ? retainerLabel(c.retainer_lower, t) : "—",
                  })
                : dash}
            </Fact>
          )}
        </dl>

        {c.discontinued_reason && <p className="text-[14px]">{t("patientDetail.earlier.reason", { reason: c.discontinued_reason })}</p>}
        <details className="group border-t border-[var(--color-border)] pt-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
            {t("patientDetail.diag.title")}
          </summary>
          {diagnosis ? (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 pb-1 pt-2 md:grid-cols-3">
              {ortho && (<>
                {c.angle_class && <Fact label={t("patientDetail.diag.angle")}>{angleLabel(c.angle_class, t)}</Fact>}
                {c.overjet_mm !== null && <Fact label={t("patientDetail.diag.overjet")}>{c.overjet_mm} mm</Fact>}
                {c.overbite_mm !== null && <Fact label={t("patientDetail.diag.overbite")}>{c.overbite_mm} mm</Fact>}
                {c.problems.length > 0 && (
                  <Fact label={t("patientDetail.diag.problems")}>{c.problems.map((p) => problemLabel(p, t)).join(", ")}</Fact>
                )}
                {c.extractions.length > 0 && <Fact label={t("patientDetail.diag.extractions")}>{c.extractions.join(", ")}</Fact>}
                {c.estimated_months !== null && (
                  <Fact label={t("patientDetail.diag.estimated")}>{t("common.unit.month", { count: c.estimated_months })}</Fact>
                )}
              </>)}
              {c.problem_notes && <Fact label={t("patientDetail.diag.problemNotes")}><span className="font-medium">{c.problem_notes}</span></Fact>}
              {c.plan_notes && <Fact label={t("patientDetail.diag.planNotes")}><span className="font-medium">{c.plan_notes}</span></Fact>}
            </dl>
          ) : (
            <p className="pb-1 pt-1 text-[13px] text-[var(--color-charcoal)]">{t("patientDetail.diag.empty")}</p>
          )}
        </details>

        {editor}
      </div>
    </Panel>
  );
}
