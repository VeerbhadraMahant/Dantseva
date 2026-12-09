"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Sparkle } from "@phosphor-icons/react";
import { login, loginDemo, type ActionResult } from "../actions";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthSubmit } from "@/components/auth/AuthSubmit";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { inputClass, labelClass, linkClass, outlineButtonClass, titleClass } from "@/components/auth/authStyles";
import { useT } from "@/lib/i18n/provider";

const initialState: ActionResult = { error: null };

export function LoginForm({ demo, googleFailed }: { demo: boolean; googleFailed: boolean }) {
  const t = useT();
  const [showPassword, setShowPassword] = useState(false);
  const [state, formAction] = useActionState(login, initialState);

  return (
    <AuthShell aside="today">
      <h1 className={titleClass}>{t("auth.login.title")}</h1>
      <p className="mb-6 text-[14px] text-[var(--color-charcoal)]">{t("auth.login.subtitle")}</p>

      <form action={formAction} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className={labelClass}>
            {t("auth.field.email")}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={demo ? DEMO_EMAIL : undefined}
            required
            className={inputClass}
          />
        </div>
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="password" className="text-[13px] font-medium text-[var(--color-charcoal)]">
              {t("auth.field.password")}
            </label>
            <Link href="/forgot-password" className={`${linkClass} text-[13px]`}>
              {t("auth.reset.forgot")}
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              defaultValue={demo ? DEMO_PASSWORD : undefined}
              required
              className={`${inputClass} pr-16`}
            />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)}
              aria-label={t(showPassword ? "auth.reset.hidePassword" : "auth.reset.showPassword")}
              className="absolute inset-y-0 right-2 min-w-11 px-2 text-[13px] font-medium text-[var(--color-ds-ocean)]">
              {t(showPassword ? "auth.reset.hide" : "auth.reset.show")}
            </button>
          </div>
        </div>

        {(state.error || googleFailed) && (
          <p role="alert" className="text-sm text-[var(--color-overdue)]">
            {state.error ?? t("auth.error.googleSignIn")}
          </p>
        )}

        <AuthSubmit>{t("auth.login.submit")}</AuthSubmit>
      </form>

      <div className="my-4 flex items-center gap-3 text-xs text-[var(--color-charcoal)]">
        <span className="h-px flex-1 bg-[var(--color-border)]" />
        {t("auth.signup.or")}
        <span className="h-px flex-1 bg-[var(--color-border)]" />
      </div>
      <GoogleSignInButton />

      {demo && (
        <form action={loginDemo} className="mt-3">
          <button type="submit" className={outlineButtonClass}>
            <Sparkle size={18} weight="fill" className="text-[var(--color-ds-ocean)]" aria-hidden />
            {t("auth.login.demoButton")}
          </button>
        </form>
      )}

      <p className="mt-6 text-sm text-[var(--color-charcoal)]">
        {t("auth.login.noAccount")}{" "}
        <Link href="/signup" className={linkClass}>
          {t("auth.login.signUp")}
        </Link>
      </p>
    </AuthShell>
  );
}
