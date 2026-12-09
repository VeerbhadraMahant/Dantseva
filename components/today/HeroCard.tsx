import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { getT } from "@/lib/i18n/server";

function SubStat({ href, value, label, dot }: { href: string; value: number; label: string; dot: string }) {
  return (
    <Link
      href={href}
      className="group flex min-h-12 items-center gap-3 rounded-full px-3 py-2 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10"
    >
      <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${dot}`} />
      <span className="flex items-baseline gap-2">
        <span className="font-[family-name:var(--font-display)] text-[32px] font-semibold leading-none tabular-nums md:text-[40px]">{value}</span>
        <span className="text-[13px] text-[var(--color-ds-mist)]">{label}</span>
      </span>
      <ArrowRight size={14} aria-hidden className="text-[var(--color-ds-mist)]" />
    </Link>
  );
}

export async function HeroCard({
  dueToday,
  overdue,
  atRisk,
  totalActive,
}: {
  dueToday: number;
  overdue: number;
  atRisk: number;
  totalActive: number;
}) {
  const { t } = await getT();
  // The number is bolded in place; word order differs per language, so split around a sentinel.
  const [ofBefore, ofAfter] = t("today.hero.ofActive", { total: "\u0001" }).split("\u0001");
  return (
    <section
      aria-labelledby="hero-title"
      className="rounded-[var(--radius-sections)] bg-[var(--color-ds-ocean)] p-5 text-white md:p-8"
    >
      <p id="hero-title" className="text-[14px] font-medium text-[var(--color-ds-mist)]">
        {t("today.hero.title")}
      </p>
      <div className="mt-1 flex items-end gap-3">
        <span className="font-[family-name:var(--font-display)] text-[56px] font-semibold leading-[0.9] tabular-nums md:text-[64px]">{dueToday}</span>
        <p className="min-w-0 pb-1.5 text-[13px] text-[var(--color-ds-mist)]">
          {ofBefore}
          <span className="font-semibold text-white tabular-nums">{totalActive}</span>
          {ofAfter}
        </p>
      </div>

      <div className="-mx-3 mt-4 flex flex-wrap gap-x-2 gap-y-1 border-t border-white/20 pt-3">
        <SubStat href="/calls?f=overdue" value={overdue} label={t("today.hero.overdue")} dot="bg-[#ff8a80]" />
        <SubStat href="/calls?f=at_risk" value={atRisk} label={t("today.hero.atRisk")} dot="bg-[#ffc266]" />
      </div>
    </section>
  );
}
