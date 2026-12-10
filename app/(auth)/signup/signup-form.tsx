"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CheckCircle, Sparkle } from "@phosphor-icons/react";
import { signup, loginDemo, type ActionResult } from "../actions";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthSubmit } from "@/components/auth/AuthSubmit";
import { inputClass, labelClass, linkClass, outlineButtonClass, titleClass } from "@/components/auth/authStyles";
import { useT } from "@/lib/i18n/provider";
import { DEMO_EMAIL } from "@/lib/demo";

const initialState: ActionResult = { error: null };

export function SignupForm({ demo }: { demo: boolean }) {
  const t = useT();
  const [showPassword, setShowPassword] = useState(false);
  const [state, formAction] = useActionState(signup, initialState);

  if (state.checkEmail) {
    return (
      <AuthShell aside="steps-account">
        <div className="text-center">
          <CheckCircle size={40} weight="fill" className="mx-auto text-[var(--color-on-track)]" aria-hidden />
          <h1 className={`${titleClass} mt-4`}>{t("auth.signup.checkEmail.title")}</h1>
          <p className="text-[var(--color-charcoal)]">
            {t("auth.signup.checkEmail.body")}
          </p>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell aside="steps-account">
      <div>
        <h1 className={titleClass}>{t("auth.signup.title")}</h1>
        <p className="mb-6 text-[14px] text-[var(--color-charcoal)]">{t("auth.signup.subtitle")}</p>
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
              placeholder={demo ? DEMO_EMAIL : undefined}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>
              {t("auth.field.password")}
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={8}
                className={`${inputClass} pr-16`}
              />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)}
                aria-label={t(showPassword ? "auth.reset.hidePassword" : "auth.reset.showPassword")}
                className="absolute inset-y-0 right-2 min-w-11 px-2 text-[13px] font-medium text-[var(--color-ds-ocean)]">
                {t(showPassword ? "auth.reset.hide" : "auth.reset.show")}
              </button>
            </div>
            <p className="mt-1 text-xs text-[var(--color-charcoal)]">{t("auth.signup.passwordHint")}</p>
          </div>

          {state.error && (
            <p role="alert" className="text-sm text-[var(--color-overdue)]">
              {state.error}
            </p>
          )}

          <AuthSubmit>{t("auth.signup.submit")}</AuthSubmit>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-[var(--color-charcoal)]">
          <span className="h-px flex-1 bg-[var(--color-border)]" />
          {t("auth.signup.or")}
          <span className="h-px flex-1 bg-[var(--color-border)]" />
        </div>
        <GoogleSignInButton />

        <form action={loginDemo} className="mt-3">
          <button type="submit" className={outlineButtonClass}>
            <Sparkle size={18} weight="fill" className="text-[var(--color-ds-ocean)]" aria-hidden />
            {t("auth.login.demoButton")}
          </button>
        </form>

        <p className="mt-6 text-sm">
          {t("auth.signup.haveAccount")}{" "}
          <Link href="/login" className={linkClass}>
            {t("auth.signup.signIn")}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
