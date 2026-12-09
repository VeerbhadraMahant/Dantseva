"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useT } from "@/lib/i18n/provider";

/** Split-screen frame for sign-in, sign-up and onboarding. Decorative shapes only, no imagery. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  return (
    <main className="flex min-h-dvh">
      <aside className="relative isolate hidden w-[42%] max-w-[520px] flex-col justify-between overflow-hidden bg-[linear-gradient(160deg,var(--color-pc-plum)_0%,var(--color-pc-plum-hover)_100%)] px-12 py-12 text-white md:flex">
        <svg
          aria-hidden
          viewBox="0 0 200 200"
          className="absolute -bottom-24 -right-24 -z-10 h-[420px] w-[420px] text-white opacity-[0.08]"
          fill="none"
          stroke="currentColor"
        >
          <circle cx="100" cy="100" r="96" strokeWidth="1" />
          <circle cx="100" cy="100" r="72" strokeWidth="1" />
          <circle cx="100" cy="100" r="48" strokeWidth="1" />
        </svg>
        <div
          aria-hidden
          className="absolute -left-20 -top-20 -z-10 h-72 w-72 rounded-full bg-[var(--color-pc-plum-mid)] opacity-30 blur-3xl"
        />

        <Link href="/" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-120.jpg"
            width={44}
            height={44}
            alt="Dantseva"
            className="h-11 w-11 shrink-0 rounded-2xl object-cover shadow-[0_4px_16px_rgba(0,0,0,0.2)] border border-white/25"
          />
          <span className="text-[20px] font-bold tracking-tight">Dantseva</span>
        </Link>

        <h2 className="text-[30px] font-semibold leading-tight tracking-[-0.02em]">{t("auth.shell.tagline")}</h2>

        <span aria-hidden />
      </aside>

      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10">
        <div className="absolute right-4 top-4">
          <LanguageSwitcher variant="pill" placement="bottom" align="end" />
        </div>
        <Link href="/" className="mb-6 flex items-center gap-2.5 md:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-80.jpg"
            width={40}
            height={40}
            alt="Dantseva"
            className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-sm border border-[var(--color-border)]"
          />
          <span className="text-[18px] font-bold tracking-tight">Dantseva</span>
        </Link>
        <div className="w-full max-w-md rounded-[var(--radius-sections)] border border-[var(--color-border)] bg-[var(--color-background)] p-8 shadow-[0_1px_2px_rgb(34_27_43/0.04),0_24px_48px_-24px_rgb(62_42_92/0.25)]">
          <div className="mb-6 flex items-center gap-3 border-b border-[var(--color-border)] pb-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-120.jpg"
              width={48}
              height={48}
              alt="Dantseva"
              className="h-12 w-12 shrink-0 rounded-2xl object-cover shadow-[0_4px_12px_rgba(62,42,92,0.15)] border border-[var(--color-border)]"
            />
            <div>
              <p className="text-[17px] font-bold tracking-tight text-[var(--color-foreground)]">Dantseva</p>
            </div>
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
