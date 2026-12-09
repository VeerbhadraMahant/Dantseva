import type { Metadata } from "next";
import Link from "next/link";
import { DotArch } from "@/components/landing/DotArch";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("landing.meta.title"), description: t("landing.meta.description") };
}

const pill = "inline-flex min-h-12 items-center justify-center rounded-full px-8 text-[16px] font-semibold";

export default async function LandingPage() {
  const { t, locale } = await getT();
  const devanagari = locale !== "en";
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1440px] flex-col px-4 pb-6 pt-4 sm:px-8">
      <header className="flex items-center justify-between py-2">
        <span className="font-[family-name:var(--font-display)] text-[34px] font-semibold leading-none tracking-wide text-[var(--color-pc-ink)]">
          Dantseva
        </span>
        <LanguageSwitcher variant="pill" placement="bottom" align="end" />
      </header>

      <section className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div>
          <h1
            className={`text-[var(--color-pc-ink)] ${
              devanagari
                ? "text-[clamp(48px,7.5vw,104px)]"
                : "text-[clamp(60px,10vw,148px)]"
            }`}
            style={{ lineHeight: devanagari ? 1.25 : 0.95 }}
          >
            {t("landing.headline")}
          </h1>
          <p className="mt-6 max-w-xl text-[18px] font-medium text-[var(--color-pc-muted)] sm:text-[20px]">
            {t("landing.tagline")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/login"
              data-pressable
              className={`${pill} bg-ds-cyan text-[var(--color-pc-ink)] hover:bg-ds-cyan-hover`}
            >
              {t("landing.cta.signIn")}
            </Link>
            <Link
              href="/signup"
              data-pressable
              className={`${pill} border border-[var(--color-border-strong)] bg-white text-[var(--color-pc-ink)] hover:border-[var(--color-pc-ink)]`}
            >
              {t("landing.cta.create")}
            </Link>
          </div>
        </div>

        <div className="rounded-[var(--radius-sections)] bg-ds-ocean p-6 sm:p-10">
          <DotArch
            animate
            alt={t("landing.arch.alt")}
            className="mx-auto w-full max-w-[460px]"
            labels={{
              l1: t("landing.arch.l1"),
              l2: t("landing.arch.l2"),
              l3: t("landing.arch.l3"),
              overdue: t("landing.arch.overdue"),
            }}
          />
        </div>
      </section>

      <section className="rounded-[var(--radius-sections)] bg-white px-6 py-10 sm:px-12 sm:py-14">
        <ol className="grid gap-10 lg:grid-cols-3 lg:gap-12">
          {(["1", "2", "3"] as const).map((n) => (
            <li key={n} className="flex gap-5">
              <span
                aria-hidden
                className="font-[family-name:var(--font-display)] text-[56px] font-semibold leading-none text-[var(--color-ds-ocean)]"
              >
                0{n}
              </span>
              <p className="text-[22px] font-medium leading-snug text-[var(--color-pc-ink)] sm:text-[26px]">
                {t(`landing.band.${n}`)}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="flex items-center justify-between px-2 pt-8">
        <span className="font-[family-name:var(--font-display)] text-[28px] font-semibold leading-none tracking-wide text-[var(--color-pc-ink)]">
          Dantseva
        </span>
        <Link href="/login" className="text-sm font-medium text-[var(--color-ds-ocean)] underline underline-offset-4">
          {t("landing.cta.signIn")}
        </Link>
      </footer>
    </main>
  );
}
