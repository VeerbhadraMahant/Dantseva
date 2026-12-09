"use client";

import { useActionState } from "react";
import { completeOnboarding, type ActionResult } from "../actions";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthSubmit } from "@/components/auth/AuthSubmit";
import { inputClass, labelClass, titleClass } from "@/components/auth/authStyles";
import { useT } from "@/lib/i18n/provider";

const initialState: ActionResult = { error: null };

export default function OnboardingPage() {
  const t = useT();
  const [state, formAction] = useActionState(completeOnboarding, initialState);

  return (
    <AuthShell aside="steps-clinic">
      <div>
        <h1 className={titleClass}>{t("auth.onboarding.title")}</h1>
        <p className="mb-6 text-[14px] text-[var(--color-charcoal)]">
          {t("auth.onboarding.subtitle")}
        </p>

        <form action={formAction} className="space-y-4" noValidate>
          <div>
            <label htmlFor="clinicName" className={labelClass}>
              {t("auth.onboarding.clinicName")}
            </label>
            <input id="clinicName" name="clinicName" type="text" autoComplete="organization" required className={inputClass} />
          </div>
          <div>
            <label htmlFor="doctorFullName" className={labelClass}>
              {t("auth.onboarding.yourName")}
            </label>
            <input id="doctorFullName" name="doctorFullName" type="text" autoComplete="name" required className={inputClass} />
          </div>

          {state.error && (
            <p role="alert" className="text-sm text-[var(--color-overdue)]">
              {state.error}
            </p>
          )}

          <AuthSubmit>{t("auth.onboarding.submit")}</AuthSubmit>
        </form>
      </div>
    </AuthShell>
  );
}
