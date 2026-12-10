"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordReset, updatePassword, type ActionResult } from "@/app/(auth)/actions";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthSubmit } from "@/components/auth/AuthSubmit";
import { inputClass, labelClass, linkClass, titleClass } from "@/components/auth/authStyles";
import { useT } from "@/lib/i18n/provider";

const initialState: ActionResult = { error: null };

export function PasswordResetForm({ update = false, expired = false }: { update?: boolean; expired?: boolean }) {
  const t = useT();
  const [state, formAction] = useActionState(update ? updatePassword : requestPasswordReset, initialState);

  return (
    <AuthShell aside="today">
      <h1 className={titleClass}>{t(update ? "auth.reset.updateTitle" : "auth.reset.requestTitle")}</h1>
      {!update && <p className="mb-5 text-[14px] text-[var(--color-charcoal)]">{t("auth.reset.requestBody")}</p>}
      {expired && <p role="alert" className="mb-4 text-sm text-[var(--color-overdue)]">{t("auth.reset.expired")}</p>}
      <form action={formAction} className="mt-5 space-y-4">
        {update ? (
          <>
            <label className={labelClass}>
              {t("auth.field.password")}
              <input name="password" type="password" autoComplete="new-password" required minLength={8} className={`${inputClass} mt-1.5`} />
            </label>
            <label className={labelClass}>
              {t("auth.reset.confirmPassword")}
              <input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} className={`${inputClass} mt-1.5`} />
            </label>
          </>
        ) : (
          <label className={labelClass}>
            {t("auth.field.email")}
            <input name="email" type="email" autoComplete="email" required className={`${inputClass} mt-1.5`} />
          </label>
        )}
        {state.error && <p role="alert" className="text-sm text-[var(--color-overdue)]">{state.error}</p>}
        {(state.checkEmail || state.resetDemo) && (
          <p role="status" className="text-sm text-[var(--color-charcoal)]">
            {t(state.resetDemo ? "auth.reset.demo" : "auth.reset.checkEmail")}
          </p>
        )}
        <AuthSubmit>{t(update ? "auth.reset.save" : "auth.reset.sendLink")}</AuthSubmit>
      </form>
      <Link href="/login" className={`${linkClass} mt-6 inline-block text-sm`}>
        {t("auth.reset.backToLogin")}
      </Link>
    </AuthShell>
  );
}
