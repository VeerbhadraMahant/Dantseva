import { getT } from "@/lib/i18n/server";

const ENTRIES = ["1", "2", "3"] as const;

/** Synthetic contact log for one patient. One role="img", no live controls. */
export async function ContactLog() {
  const { t } = await getT();
  return (
    <div role="img" aria-label={t("landing.log.label")} className="rounded-[24px] border border-[var(--color-border)] bg-white p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3 pb-3">
        <span className="text-[17px] font-semibold">Riya K., 16</span>
        <span className="text-[13px] font-medium text-[var(--color-pc-muted)]">{t("landing.log.title")}</span>
      </div>
      <ul>
        {ENTRIES.map((n) => (
          <li key={n} className="flex items-center justify-between gap-4 border-t border-[var(--color-border)] py-3.5">
            <span className="text-[15px] font-semibold">{t(`landing.log.e${n}`)}</span>
            <span className="num shrink-0 text-[13px] font-medium text-[var(--color-pc-muted)]">{t(`landing.log.t${n}`)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
