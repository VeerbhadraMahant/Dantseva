"use client";

import { useActionState, useTransition } from "react";
import { updateScheduleItem, type ActionResult } from "@/app/(app)/settings/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { withSuccessToast } from "@/components/Toaster";
import { inputClass, labelClass } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";
import type { ScheduleAnchor } from "@/lib/schedule";

const initialState: ActionResult = { error: null };

export function ScheduleItemRow({
  id,
  name,
  anchor,
  offsetStartDays,
  offsetEndDays,
  isCritical,
}: {
  id: string;
  name: string;
  anchor: ScheduleAnchor;
  offsetStartDays: number;
  offsetEndDays: number;
  isCritical: boolean;
}) {
  const t = useT();
  const [state, formAction, isPending] = useActionState(
    withSuccessToast((_prev: ActionResult, fd: FormData) => updateScheduleItem(id, fd), t("settings.schedule.toast")),
    initialState,
  );
  const [, startSubmit] = useTransition();
  // Submit via onSubmit: React resets uncontrolled fields after an action-prop submit even on error.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startSubmit(() => formAction(fd));
  };

  const summary = t(isCritical ? "settings.schedule.summaryCritical" : "settings.schedule.summary", {
    name,
    from: offsetStartDays,
    to: offsetEndDays,
    anchor: t(anchor === "start" ? "settings.schedule.anchorStart" : "settings.schedule.anchorDebond").toLowerCase(),
  });

  return (
    <details className="group border-b border-[var(--color-border)] last:border-0">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[14px] [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 wrap-anywhere">{summary}</span>
        <span className="shrink-0 rounded-full border border-[var(--color-border)] px-3 py-1.5 text-[13px] font-medium group-open:bg-[var(--color-ds-mist)]">
          {t("settings.schedule.edit")}
        </span>
      </summary>
      <form onSubmit={onSubmit} className="grid gap-3 pb-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-name`} className={labelClass}>{t("settings.schedule.name")}</label>
          <input id={`${id}-name`} name="name" defaultValue={name} maxLength={80} required className={inputClass} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-anchor`} className={labelClass}>{t("settings.schedule.anchor")}</label>
          <select id={`${id}-anchor`} name="anchor" defaultValue={anchor} className={inputClass}>
            <option value="start">{t("settings.schedule.anchorStart")}</option>
            <option value="debond">{t("settings.schedule.anchorDebond")}</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-from`} className={labelClass}>{t("settings.schedule.fromDay")}</label>
          <input id={`${id}-from`} name="offsetStartDays" type="number" min={0} max={3650} defaultValue={offsetStartDays} required className={inputClass} />
        </div>
        <div>
          <label htmlFor={`${id}-to`} className={labelClass}>{t("settings.schedule.toDay")}</label>
          <input id={`${id}-to`} name="offsetEndDays" type="number" min={0} max={3650} defaultValue={offsetEndDays} required className={inputClass} />
        </div>
        <label className="flex min-h-11 items-center gap-2 text-[14px] sm:col-span-2">
          <input type="checkbox" name="isCritical" defaultChecked={isCritical} className="size-4" />
          {t("settings.schedule.critical")}
        </label>
        {state.error && <p role="alert" className="text-sm text-[var(--color-overdue)] sm:col-span-2">{state.error}</p>}
        <div className="sm:col-span-2">
          <SubmitButton pending={isPending}>{t("settings.schedule.save")}</SubmitButton>
        </div>
      </form>
    </details>
  );
}
