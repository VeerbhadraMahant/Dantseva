import type { Metadata } from "next";
import Link from "next/link";
import { CaseTimeline } from "@/components/landing/CaseTimeline";
import { ContactLog } from "@/components/landing/ContactLog";
import { GROUPS } from "@/components/landing/groups";
import { ReminderBubbles } from "@/components/landing/ReminderBubbles";
import { TodayPreview } from "@/components/landing/TodayPreview";
import { VisitFormPreview } from "@/components/landing/VisitFormPreview";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("landing.meta.title"), description: t("landing.meta.description") };
}

const pill = "inline-flex min-h-12 items-center justify-center rounded-full px-8 text-[16px] font-semibold";
const cyanPill = `${pill} bg-ds-cyan text-[var(--color-pc-ink)] hover:bg-ds-cyan-hover`;
const whitePill = `${pill} border border-[var(--color-border-strong)] bg-white text-[var(--color-pc-ink)] hover:border-[var(--color-pc-ink)]`;
const wordmark = "font-[family-name:var(--font-display)] font-semibold leading-none tracking-wide text-[var(--color-pc-ink)]";
const band = "border-t border-[var(--color-border)] py-16 lg:py-24";
const split = "grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16";
const h2 = "text-[clamp(30px,3.4vw,46px)] font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--color-pc-ink)] text-balance";
const lead = "mt-5 max-w-[60ch] text-[17px] font-medium text-[var(--color-pc-muted)] sm:text-[18px]";
const rise = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export default async function LandingPage() {
  const { t, locale } = await getT();
  const devanagari = locale !== "en";
  const signIn = t("landing.cta.signIn");
  const create = t("landing.cta.create");
  const display = { lineHeight: devanagari ? 1.2 : 0.95 };
  const closeStyle = { ...display, fontFamily: "var(--font-display)" };

  return (
    <main className="mx-auto flex min-h-dvh max-w-[1440px] flex-col px-4 pb-8 pt-4 sm:px-8">
      <header className="flex items-center justify-between gap-3 py-2">
        <span className={`${wordmark} text-[34px]`}>Dantseva</span>
        <div className="flex items-center gap-1">
          <LanguageSwitcher variant="pill" placement="bottom" align="end" />
          <Link
            href="/login"
            className="-mr-4 inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold text-[var(--color-ds-ocean)] underline underline-offset-4"
          >
            {signIn}
          </Link>
        </div>
      </header>

      <section className="grid items-center gap-10 py-8 lg:min-h-[calc(100dvh-5rem)] lg:grid-cols-[5fr_7fr] lg:gap-12 lg:py-6">
        <div className="lp-rise" style={rise(0)}>
          <h1
            className={`text-balance text-[var(--color-pc-ink)] ${
              devanagari ? "text-[clamp(44px,6.4vw,100px)]" : "text-[clamp(56px,5.9vw,104px)]"
            }`}
            style={display}
          >
            {t("landing.headline")}
          </h1>
          <p className="mt-6 max-w-[34rem] text-[17px] font-medium text-[var(--color-pc-muted)] sm:text-[18px]">
            {t("landing.lead")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" data-pressable className={cyanPill}>{signIn}</Link>
            <Link href="/signup" data-pressable className={whitePill}>{create}</Link>
          </div>
        </div>
        <div className="on-ocean lp-rise rounded-[var(--radius-sections)] bg-ds-ocean p-3 sm:p-6 lg:p-7" style={rise(120)}>
          <TodayPreview variant="full" />
        </div>
      </section>

      <section className={band}>
        <div className={split}>
          <div>
            <h2 className={h2}>{t("landing.today.title")}</h2>
            <p className={lead}>{t("landing.today.body")}</p>
          </div>
          <ContactLog />
        </div>
        <ul className="mt-12 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:mt-16 lg:grid-cols-5">
          {GROUPS.map((g) => (
            <li key={g.id} className="border-t border-[var(--color-border)] pt-4">
              <div className="flex items-center gap-2 text-[16px] font-semibold text-[var(--color-pc-ink)]">
                <span className={`size-2.5 shrink-0 rounded-full ${g.dot}`} />
                {t(`landing.group.${g.id}`)}
              </div>
              <p className="mt-2 text-[15px] font-medium text-[var(--color-pc-muted)]">{t(`landing.today.${g.id}`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={band}>
        <div className={split}>
          <div className="lg:order-2">
            <h2 className={h2}>{t("landing.visit.title")}</h2>
            <p className={lead}>{t("landing.visit.body")}</p>
          </div>
          <div className="lg:order-1">
            <VisitFormPreview />
          </div>
        </div>
      </section>

      <section className={band}>
        <div className="max-w-[48rem]">
          <h2 className={h2}>{t("landing.case.title")}</h2>
          <p className={lead}>{t("landing.case.body")}</p>
        </div>
        <div className="mt-10 lg:mt-14">
          <CaseTimeline t={{ "landing.case.label": t("landing.case.label"), "landing.case.consultation": t("landing.case.consultation"), "landing.case.records": t("landing.case.records"), "landing.case.bonding": t("landing.case.bonding"), "landing.case.adjustments": t("landing.case.adjustments"), "landing.case.debond": t("landing.case.debond"), "landing.case.retainer": t("landing.case.retainer"), "landing.case.s1": t("landing.case.s1"), "landing.case.s2": t("landing.case.s2"), "landing.case.s3": t("landing.case.s3"), "landing.case.s4": t("landing.case.s4"), "landing.case.s5": t("landing.case.s5") }} />
        </div>
      </section>

      <section className={band}>
        <div className={split}>
          <div>
            <h2 className={h2}>{t("landing.remind.title")}</h2>
            <p className={lead}>{t("landing.remind.body")}</p>
          </div>
          <ReminderBubbles />
        </div>
      </section>

      <section className={band}>
        <h2 className={h2}>{t("landing.practice.title")}</h2>
        <div className="mt-10 grid md:grid-cols-2 md:gap-x-16">
          {(["fees", "excel", "phone", "clinic"] as const).map((k) => (
            <div key={k} className="border-t border-[var(--color-border)] py-7">
              <h3 className="text-[18px] font-semibold text-[var(--color-pc-ink)]">{t(`landing.practice.${k}.title`)}</h3>
              <p className="mt-2 max-w-[52ch] text-[16px] font-medium text-[var(--color-pc-muted)]">{t(`landing.practice.${k}.body`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={`${band} flex flex-col items-start gap-8`}>
        <h2
          className={`${wordmark} text-balance ${devanagari ? "text-[clamp(44px,6.4vw,100px)]" : "text-[clamp(56px,8vw,120px)]"}`}
          style={closeStyle}
        >
          {t("landing.close.title")}
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/signup" data-pressable className={cyanPill}>{create}</Link>
          <Link href="/login" data-pressable className={whitePill}>{signIn}</Link>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-[var(--color-border)] pt-6">
        <span className={`${wordmark} text-[28px]`}>Dantseva</span>
        <p className="order-last w-full text-[13px] font-medium text-[var(--color-pc-muted)] sm:order-none sm:w-auto">{t("landing.footer.note")}</p>
        <div className="flex items-center gap-1">
          <LanguageSwitcher variant="pill" placement="top" align="end" />
          <Link href="/login" className="inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold text-[var(--color-ds-ocean)] underline underline-offset-4">
            {signIn}
          </Link>
        </div>
      </footer>
    </main>
  );
}
