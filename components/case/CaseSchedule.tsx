import { todayInClinicTimezone, toISODate } from "@/lib/today";
import type { Translator } from "@/lib/i18n/translate-client";
import type { Locale } from "@/lib/i18n/config";
import { formatShortDate } from "@/lib/format";
import { careStatusLabel } from "@/lib/clinicalLabels";
import { Empty, Panel, Tag, td, th } from "@/components/ui";
import { MarkDoneButton } from "@/components/MarkDoneButton";
import type { CareEventRecord } from "@/app/(app)/patients/[id]/data";
import { EVENT_TONE, eventName } from "@/components/case/labels";

/** Scheduled items of the open case (progress and final records, retention checks) with their status. */
export function CaseSchedule({ t, locale, patientId, todayIso, events }: {
  t: Translator;
  locale: Locale;
  patientId: string;
  todayIso: string;
  events: CareEventRecord[];
}) {
  const status = (e: CareEventRecord) =>
    e.status === "skipped"
      ? t(e.skipped_reason === "case_closed" ? "patientDetail.schedule.skipClosed" : "patientDetail.schedule.skipPast")
      : careStatusLabel(e.status, t);
  return (
    <Panel title={t("patientDetail.schedule.title")} count={events.length}>
      {events.length === 0 ? (
        <Empty>{t("patientDetail.schedule.empty")}</Empty>
      ) : (
        <div className="overflow-x-auto" role="region" aria-label={t("patientDetail.schedule.title")} tabIndex={0}>
          <table className="w-full text-[14px]">
            <thead>
              <tr>
                <th className={th}>{t("patientDetail.schedule.item")}</th>
                <th className={th}>{t("patientDetail.schedule.window")}</th>
                <th className={th}>{t("common.status")}</th>
                <th className={th}><span className="sr-only">{t("patientDetail.schedule.action")}</span></th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id} className={e.status === "done" || e.status === "skipped" ? "text-[var(--color-charcoal)]" : ""}>
                  <td className={`${td} ${e.status === "done" ? "" : "font-medium"}`}>{eventName(e.name, t)}</td>
                  <td className={`${td} num whitespace-nowrap text-[13px]`}>
                    {formatShortDate(e.due_from, locale)} – {formatShortDate(e.due_to, locale)}
                  </td>
                  <td className={td}>
                    <Tag tone={EVENT_TONE[e.status] ?? "neutral"}>{status(e)}</Tag>
                    {e.status === "done" && e.completed_at && (
                      <span className="num ml-1.5 text-[12px]">{formatShortDate(toISODate(todayInClinicTimezone(new Date(e.completed_at))), locale)}</span>
                    )}
                  </td>
                  <td className={`${td} text-right`}>
                    {(e.status === "due" || e.status === "overdue" || e.status === "done") && (
                      <MarkDoneButton careEventId={e.id} patientId={patientId} todayIso={todayIso} done={e.status === "done"} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
