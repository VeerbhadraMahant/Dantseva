"use client";

import { useActionState } from "react";
import { updateRiskThresholds, type ActionResult } from "@/app/(app)/settings/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { withSuccessToast } from "@/components/Toaster";
import { inputClass, labelClass } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

const initialState: ActionResult = { error: null };

export function RiskThresholdsForm({ atRiskDays, lostDays, waitingStartDays }: { atRiskDays: number; lostDays: number; waitingStartDays: number }) {
  const t = useT();
  const [state, formAction] = useActionState(withSuccessToast(updateRiskThresholds, t("settings.thresholds.toast")), initialState);

  const field = (name: string, label: string, hint: string, value: number) => (
    <div>
      <label htmlFor={name} className={labelClass}>{label}</label>
      <input id={name} name={name} type="number" min={1} defaultValue={value} className={inputClass} required aria-describedby={`${name}-hint`} />
      <p id={`${name}-hint`} className="mt-1 text-[12px] text-[var(--color-charcoal)]">{hint}</p>
    </div>
  );

  return (
    <form action={formAction} className="grid max-w-md gap-3 sm:grid-cols-2">
      {field("riskAtRiskDays", t("settings.thresholds.atRisk"), t("settings.thresholds.atRiskHint"), atRiskDays)}
      {field("riskLostDays", t("settings.thresholds.lost"), t("settings.thresholds.lostHint"), lostDays)}
      <div className="sm:col-span-2">
        {field("waitingStartDays", t("settings.thresholds.waitingStart"), t("settings.thresholds.waitingStartHint"), waitingStartDays)}
      </div>
      {state.error && <p role="alert" className="text-sm text-[var(--color-overdue)] sm:col-span-2">{state.error}</p>}
      <div className="sm:col-span-2">
        <SubmitButton>{t("settings.thresholds.save")}</SubmitButton>
      </div>
    </form>
  );
}
