"use client";

import { useActionState, useTransition } from "react";
import { updateClinicDetails, type ActionResult } from "@/app/(app)/settings/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { withSuccessToast } from "@/components/Toaster";
import { useT } from "@/lib/i18n/provider";

const initialState: ActionResult = { error: null };
const inputClass =
  "min-h-10 w-full rounded-[var(--radius-buttons)] border border-[var(--color-border-strong)] bg-[var(--color-background)] px-3 py-2 text-sm focus:border-[var(--color-primary)]";
const labelClass = "mb-1 block text-xs font-medium text-[var(--color-charcoal)]";

export function ClinicDetailsForm({ name, city, phone }: { name: string; city: string | null; phone: string | null }) {
  const t = useT();
  const [state, formAction, isPending] = useActionState(withSuccessToast(updateClinicDetails, t("settings.clinic.toast")), initialState);
  const [, startSubmit] = useTransition();
  // Submit via onSubmit: React resets uncontrolled fields after an action-prop submit even on error.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startSubmit(() => formAction(fd));
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor="name" className={labelClass}>
          {t("settings.clinic.name")}
        </label>
        <input id="name" name="name" defaultValue={name} className={inputClass} required />
      </div>
      <div>
        <label htmlFor="city" className={labelClass}>
          {t("settings.clinic.city")}
        </label>
        <input id="city" name="city" defaultValue={city ?? ""} placeholder={t("settings.clinic.cityPlaceholder")} className={inputClass} />
      </div>
      <div>
        <label htmlFor="phone" className={labelClass}>
          {t("settings.clinic.phone")}
        </label>
        <input id="phone" name="phone" type="tel" defaultValue={phone ?? ""} placeholder={t("settings.clinic.phonePlaceholder")} className={inputClass} />
      </div>
      {state.error && <p className="sm:col-span-2 text-sm text-[var(--color-overdue)]">{state.error}</p>}
      <div className="sm:col-span-2">
        <SubmitButton pending={isPending}>{t("settings.clinic.save")}</SubmitButton>
      </div>
    </form>
  );
}
