"use client";

import Link from "next/link";
import { DotArch } from "@/components/landing/DotArch";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useT } from "@/lib/i18n/provider";

const wordmark = "font-[family-name:var(--font-display)] text-[34px] font-semibold leading-none tracking-wide";

/** Frame for sign-in, sign-up and onboarding: a white panel on the ice canvas, plus an ocean panel on wide screens. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  return (
    <main className="flex min-h-dvh gap-4 p-4">
      <aside className="hidden w-[38%] max-w-[480px] flex-col justify-between rounded-[var(--radius-sections)] bg-ds-ocean p-10 text-white md:flex">
        <Link href="/" className={wordmark}>
          Dantseva
        </Link>
        <DotArch className="mx-auto w-full max-w-[260px]" />
        <p className="font-[family-name:var(--font-display)] text-[40px] font-medium leading-[1.05] tracking-wide">
          {t("auth.shell.tagline")}
        </p>
      </aside>

      <div className="relative flex flex-1 flex-col items-center justify-center rounded-[var(--radius-sections)] px-2 py-10">
        <div className="absolute right-2 top-2">
          <LanguageSwitcher variant="pill" placement="bottom" align="end" />
        </div>
        <Link href="/" className={`${wordmark} mb-6 text-[var(--color-pc-ink)] md:hidden`}>
          Dantseva
        </Link>
        <div className="w-full max-w-md rounded-[var(--radius-sections)] border border-[var(--color-border)] bg-white p-8 sm:p-10">
          {children}
        </div>
      </div>
    </main>
  );
}
