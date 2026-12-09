import type { Locale } from "@/lib/i18n/config";
import type { Translator } from "@/lib/i18n/translate-client";
import { fmtDay, istDay } from "./dates";
import { GROUPS, type GroupId } from "./groups";

type Tone = "due" | "risk" | "lost";
type Row = { name: string; detail: string; tag: { label: string; tone: Tone } };

const TAG: Record<Tone, string> = {
  due: "bg-[var(--color-pc-delivered-soft)] text-[var(--color-pc-delivered)]",
  risk: "bg-[var(--color-pc-risk-soft)] text-[var(--color-pc-risk)]",
  lost: "bg-[var(--color-pc-overdue-soft)] text-[var(--color-pc-overdue)]",
};
const TAG_DOT: Record<Tone, string> = {
  due: "bg-[var(--color-pc-delivered)]",
  risk: "bg-[var(--color-pc-risk)]",
  lost: "bg-[var(--color-pc-overdue)]",
};
const COUNTS: Record<GroupId, number> = { due: 6, overdue: 3, retention: 2, aligners: 1, waiting: 2 };

const ghost =
  "hidden h-8 items-center rounded-full border border-[var(--color-border)] bg-white px-3 text-[12px] font-semibold text-[var(--color-pc-ink)] @[560px]:inline-flex";

/**
 * Synthetic Today list drawn as HTML. The whole frame is one role="img" with a summary label,
 * so the fake WhatsApp and Call buttons are never reachable by keyboard or screen reader.
 * "compact" (auth pages) keeps rows for the first two groups and shows the rest as one-line headers.
 */
export function TodayPreviewView({ variant, t, locale }: { variant: "full" | "compact"; t: Translator; locale: Locale }) {
  const full = variant === "full";
  const dateText = fmtDay(istDay(), locale, { weekday: "long", day: "numeric", month: "long" });

  const rows: Record<GroupId, Row[]> = {
    due: [
      { name: "Aarav S., 14", detail: `${t("landing.preview.adjustment")}, Upper 16x22 NiTi`, tag: { label: t("landing.preview.status.due"), tone: "due" } },
      { name: "Meera P., 29", detail: `${t("landing.preview.alignerCheck")}, ${t("landing.preview.tray", { n: 14, total: 30 })}`, tag: { label: t("landing.preview.status.due"), tone: "due" } },
      { name: "Kabir J., 11", detail: t("landing.preview.adjustment"), tag: { label: t("landing.preview.status.due"), tone: "due" } },
    ],
    overdue: [
      { name: "Riya K., 16", detail: t("landing.preview.daysLate", { count: 12 }), tag: { label: t("landing.preview.status.atRisk"), tone: "risk" } },
      { name: "Sanjay D., 34", detail: t("landing.preview.daysLate", { count: 41 }), tag: { label: t("landing.preview.status.lost"), tone: "lost" } },
    ],
    retention: [{ name: "Ananya R., 19", detail: t("landing.preview.retainer"), tag: { label: t("landing.preview.status.due"), tone: "due" } }],
    aligners: [{ name: "Ishaan M., 24", detail: t("landing.preview.lastTray"), tag: { label: t("landing.preview.status.due"), tone: "due" } }],
    waiting: [{ name: "Tanvi G., 12", detail: t("landing.preview.records"), tag: { label: t("landing.preview.status.waiting"), tone: "due" } }],
  };

  let step = 0;
  return (
    <div
      role="img"
      aria-label={t("landing.preview.label")}
      className="@container rounded-[24px] border border-[var(--color-border)] bg-white p-3 text-[var(--color-pc-ink)] sm:p-5"
    >
      <div className="flex items-baseline justify-between gap-3 px-1 pb-2">
        <span className="text-[15px] font-semibold">{t("landing.preview.title")}</span>
        <span className="text-[13px] font-medium text-[var(--color-pc-muted)]">{dateText}</span>
      </div>
      {GROUPS.map((g, gi) => {
        const showRows = (full || gi < 2) && rows[g.id].length > 0;
        // On phones only the first two groups keep their rows.
        const rowCls = gi < 2 ? "" : "max-md:hidden";
        return (
          <div key={g.id} className="border-t border-[var(--color-border)]">
            <div className="flex min-h-8 items-center gap-2 py-1 pl-1">
              <span className={`size-2 shrink-0 rounded-full ${g.dot}`} />
              <span className="flex-1 text-[14px] font-semibold">{t(`landing.group.${g.id}`)}</span>
              <span className="num rounded-full bg-[var(--color-ds-mist)] px-2.5 text-[12px] font-semibold leading-5">{COUNTS[g.id]}</span>
            </div>
            {showRows && (
              <ul className={rowCls}>
                {rows[g.id].map((r) => (
                  <li
                    key={r.name}
                    className="lp-rise flex items-center gap-2 border-t border-[var(--color-border)] py-1.5 pl-1 first:border-t-0"
                    style={{ "--d": `${280 + 40 * step++}ms` } as React.CSSProperties}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-semibold leading-tight">{r.name}</span>
                      <span className="block text-[13px] font-medium leading-tight text-[var(--color-pc-muted)]">{r.detail}</span>
                    </span>
                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${TAG[r.tag.tone]}`}>
                      <span className={`size-1.5 rounded-full ${TAG_DOT[r.tag.tone]}`} />
                      {r.tag.label}
                    </span>
                    <span className={ghost}>{t("landing.preview.whatsapp")}</span>
                    <span className={ghost}>{t("landing.preview.call")}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
