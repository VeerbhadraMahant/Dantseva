"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { TodayPreviewView } from "@/components/landing/TodayPreviewView";
import { useLocale, useT } from "@/lib/i18n/provider";

const wordmark = "font-[family-name:var(--font-display)] text-[34px] font-semibold leading-none tracking-wide";
const STEPS = ["auth.aside.step1", "auth.aside.step2", "auth.aside.step3"] as const;
type Aside = "today" | "steps-account" | "steps-clinic";

function Steps({ current }: { current: 0 | 1 }) {
  const t = useT();
  return (
    <ol className="mt-8 space-y-3">
      {STEPS.map((key, i) => {
        const state = i < current ? "done" : i === current ? "now" : "next";
        return (
          <li
            key={key}
            aria-current={state === "now" ? "step" : undefined}
            className="flex min-h-12 items-center gap-3 rounded-full border border-white/20 px-4 py-2"
          >
            <span
              className={`num flex size-6 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold ${
                state === "now" ? "bg-ds-cyan text-[var(--color-pc-ink)]" : "text-white/70"
              }`}
            >
              {state === "done" && (
                <svg viewBox="0 0 24 24" className="size-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              )}
              {state !== "done" && i + 1}
            </span>
            <span className="flex-1 text-[16px] font-medium">{t(key)}</span>
            {state === "now" && (
              <span className="rounded-full bg-[var(--color-ds-mist)] px-2.5 text-[12px] font-semibold leading-5 text-[var(--color-pc-ink)]">
                {t("auth.aside.now")}
              </span>
            )}
            {state === "done" && <span className="sr-only">{t("auth.aside.done")}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Frame for the auth screens: form card on the ice canvas, one ocean panel (wide screens) or slim band (phones). */
export function AuthShell({ children, aside }: { children: React.ReactNode; aside: Aside }) {
  const t = useT();
  const locale = useLocale();
  return (
    <main className="flex min-h-dvh gap-4 p-4">
      <div className="flex min-w-0 flex-1 flex-col lg:basis-[55%] lg:flex-none">
        <header className="on-ocean-mobile flex min-h-16 items-center justify-between rounded-[24px] bg-ds-ocean px-5 text-white lg:min-h-0 lg:bg-transparent lg:px-2 lg:text-[var(--color-pc-ink)]">
          <Link href="/" className={wordmark}>
            Dantseva
          </Link>
          <div className="lg:hidden">
            <LanguageSwitcher variant="pill" placement="bottom" align="end" />
          </div>
        </header>
        <div className="flex flex-1 items-center justify-center py-6 lg:py-4">
          <div className="au-rise w-full max-w-md rounded-[24px] border border-[var(--color-border)] bg-white p-6 sm:p-8">
            {children}
          </div>
        </div>
      </div>

      <aside
        className="on-ocean au-rise relative hidden min-w-0 flex-col justify-start rounded-[var(--radius-sections)] bg-ds-ocean p-10 pt-[clamp(5.5rem,13vh,8rem)] text-white lg:flex lg:basis-[45%]"
        style={{ "--d": "60ms" } as React.CSSProperties}
      >
        <div className="absolute right-4 top-4">
          <LanguageSwitcher variant="pill" placement="bottom" align="end" />
        </div>
        <div className="mx-auto w-full max-w-[520px]">
          <h2 className="mb-6 text-[32px] leading-tight text-white" style={{ fontWeight: 500 }}>
            {t(aside === "today" ? "auth.aside.todayHeading" : "auth.aside.stepsHeading")}
          </h2>
          {aside === "today" ? <TodayPreviewView variant="compact" t={t} locale={locale} /> : <Steps current={aside === "steps-account" ? 0 : 1} />}
        </div>
      </aside>
    </main>
  );
}
