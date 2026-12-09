import Link from "next/link";
import { ArrowRight, PhoneCall } from "@phosphor-icons/react/dist/ssr";
import { getT } from "@/lib/i18n/server";
import { buttonPrimary } from "@/components/ui";

function SubStat({ href, value, label, dot }: { href: string; value: number; label: string; dot: string }) {
  return (
    <Link
      href={href}
      className="group flex min-h-12 items-center gap-3 rounded-full px-3 py-2 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/10"
    >
      <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${dot}`} />
      <span className="flex items-baseline gap-2">
        <span className="font-[family-name:var(--font-display)] text-[32px] font-semibold leading-none tabular-nums">{value}</span>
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
      className="on-ocean rounded-[var(--radius-sections)] bg-[var(--color-ds-ocean)] p-5 text-white md:p-8"
    >
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-[family-name:var(--font-display)] text-[48px] font-semibold leading-none tabular-nums">{dueToday}</span>
        <span id="hero-title" className="text-[16px] font-semibold">
          {t("today.hero.title")}
        </span>
        <span className="text-[13px] text-[var(--color-ds-mist)]">
          {ofBefore}
          <span className="font-semibold text-white tabular-nums">{totalActive}</span>
          {ofAfter}
        </span>
      </p>

      <div className="mt-4 flex flex-col gap-3 border-t border-white/20 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-3 flex flex-wrap gap-x-2 gap-y-1">
          <SubStat href="/calls?f=overdue" value={overdue} label={t("today.hero.overdue")} dot="bg-[var(--color-ds-overdue-dot)]" />
          <SubStat href="/calls?f=at_risk" value={atRisk} label={t("today.hero.atRisk")} dot="bg-[var(--color-ds-risk-dot)]" />
        </div>
        <Link href="/calls" data-pressable className={buttonPrimary}>
          <PhoneCall size={18} aria-hidden />
          {t("today.quick.calls")}
        </Link>
      </div>
    </section>
  );
}
