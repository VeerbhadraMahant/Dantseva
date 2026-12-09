import type { Translator } from "@/lib/i18n/translate-client";
import type { Locale } from "@/lib/i18n/config";
import { formatShortDate } from "@/lib/format";
import { Empty, Panel } from "@/components/ui";
import type { VisitRecord } from "@/app/(app)/patients/[id]/data";
import { ratingLabel, visitTypeLabel } from "@/components/case/labels";

/** Dense visit list, newest first: date, type, what was done, notes. */
export function VisitHistory({ t, locale, visits }: { t: Translator; locale: Locale; visits: VisitRecord[] }) {
  return (
    <Panel title={t("patientDetail.visits.title")} count={visits.length}>
      {visits.length === 0 ? (
        <Empty>{t("patientDetail.visits.empty")}</Empty>
      ) : (
        <ul>
          {visits.map((v) => {
            const details = [
              v.upper_wire || v.lower_wire ? t("patientDetail.visits.wires", { upper: v.upper_wire || "—", lower: v.lower_wire || "—" }) : null,
              v.aligner_tray !== null ? t("patientDetail.visits.tray", { tray: v.aligner_tray }) : null,
              v.elastics,
              v.oral_hygiene ? t("patientDetail.visits.hygiene", { rating: ratingLabel(v.oral_hygiene, t) }) : null,
              v.compliance ? t("patientDetail.visits.compliance", { rating: ratingLabel(v.compliance, t) }) : null,
              v.next_visit_date ? t("patientDetail.visits.next", { date: formatShortDate(v.next_visit_date, locale) }) : null,
            ].filter(Boolean);
            return (
              <li key={v.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 border-t border-[var(--color-border)]/70 px-4 py-3 text-[14px]">
                <time dateTime={v.visit_date} className="num text-[13px] font-medium text-[var(--color-charcoal)]">
                  {formatShortDate(v.visit_date, locale)}
                </time>
                <div className="min-w-0">
                  <p className="font-semibold">{visitTypeLabel(v.visit_type, t)}</p>
                  {details.length > 0 && <p className="num text-[13px] text-[var(--color-charcoal)]">{details.join(" · ")}</p>}
                  {v.notes && <p className="mt-0.5 whitespace-pre-line break-words text-[13px]">{v.notes}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
