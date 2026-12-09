import { Users } from "@phosphor-icons/react/dist/ssr";
import { getT } from "@/lib/i18n/server";

/**
 * =========================================================================
 * ANC CLINICAL COMPLIANCE FORMULA (Clinical Audit Documentation):
 *
 * ANC Compliance Rate (%) =
 *   (Active Pregnancies with 100% Milestones Attended on Schedule / Total Active Pregnancies) * 100
 *
 * Clinical Definition for Doctors:
 * - A pregnant mother is considered "Compliant / On-Schedule" if she has ZERO
 *   overdue visits, laboratory investigations, ultrasound scans, or tetanus toxoid
 *   injections relative to her current gestational age.
 * - Delivered and closed pregnancies are excluded from this metric to avoid
 *   artificially depressing compliance scores.
 * - If Total Active Pregnancies = 0, rate is defined as 0% (no NaN or division by zero).
 * =========================================================================
 */

export interface TrimesterBreakdown {
  t1: number; // 1 to 12 weeks
  t2: number; // 13 to 27 weeks
  t3: number; // 28+ weeks
}

export interface ClinicAnalyticsProps {
  totalActive: number;
  compliantCount: number;
  complianceRate: number;
  trimester: TrimesterBreakdown;
  contactsAttempted: number;
  contactsReached: number;
  contactSuccessRate: number;
  overdueCount: number;
  deliveriesThisMonth: number;
}

function Row({ figure, unit, label, support }: { figure: React.ReactNode; unit?: string; label: string; support: string }) {
  return (
    <li className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">
      <p className="w-24 shrink-0 font-[family-name:var(--font-display)] text-[40px] font-semibold leading-none tabular-nums text-pc-ink">
        {figure}
        {unit && <span className="ml-1 text-[20px]">{unit}</span>}
      </p>
      <div className="min-w-0">
        <h3 className="text-[14px] font-semibold text-pc-ink">{label}</h3>
        <p className="text-[12px] text-pc-muted">{support}</p>
      </div>
    </li>
  );
}

export async function ClinicAnalyticsSummary({
  totalActive,
  compliantCount,
  complianceRate,
  trimester,
  contactsAttempted,
  contactsReached,
  contactSuccessRate,
  overdueCount,
  deliveriesThisMonth,
}: ClinicAnalyticsProps) {
  const { t } = await getT();

  return (
    <section aria-labelledby="analytics-title" className="space-y-3">
      <h2 id="analytics-title" className="px-1 text-[17px] font-semibold">
        {t("today.overview.title")}
      </h2>

      {totalActive === 0 ? (
        <div className="border border-pc-line bg-pc-card rounded-[var(--radius-cards)] p-6 text-center">
          <Users size={28} className="mx-auto mb-2 text-pc-muted" aria-hidden />
          <p className="text-[15px] font-medium">{t("today.overview.emptyTitle")}</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-pc-muted">
            {t("today.overview.emptyBody")}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-pc-line rounded-[var(--radius-cards)] border border-pc-line bg-pc-card p-5">
          <Row
            figure={complianceRate}
            unit="%"
            label={t("today.overview.compliance")}
            support={t("today.overview.complianceCount", { done: compliantCount, total: totalActive })}
          />
          <Row
            figure={contactSuccessRate}
            unit="%"
            label={t("today.overview.contact")}
            support={t("today.overview.contactCount", { reached: contactsReached, attempted: contactsAttempted })}
          />
          <Row
            figure={totalActive}
            label={`${t("today.overview.cohort")} · ${t("today.overview.mothers", { count: totalActive })}`}
            support={`${t("today.overview.t1")} ${trimester.t1} · ${t("today.overview.t2")} ${trimester.t2} · ${t("today.overview.t3")} ${trimester.t3}`}
          />
          <Row
            figure={deliveriesThisMonth}
            label={`${t("today.overview.deliveries")} · ${t("today.overview.delivered")}`}
            support={overdueCount > 0 ? t("today.overview.withOverdue", { count: overdueCount }) : t("today.overview.allOnTrack")}
          />
        </ul>
      )}
    </section>
  );
}
