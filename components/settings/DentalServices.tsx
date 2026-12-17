"use client";

import { useActionState, useState } from "react";
import { updateDentalServices } from "@/app/(app)/settings/actions";
import { CATALOG, specialtyLabel, treatmentLabel, TREATMENTS } from "@/lib/dental";
import { useT } from "@/lib/i18n/provider";
import { SubmitButton } from "../SubmitButton";
import { withSuccessToast } from "../Toaster";

export function DentalServices({ disabled }: { disabled: string[] }) {
  const t = useT();
  const [state, action, pending] = useActionState(withSuccessToast(updateDentalServices, t("dental.saved")), { error: null });
  const [enabled, setEnabled] = useState(() => new Set(TREATMENTS.filter((id) => !disabled.includes(id))));

  function toggle(ids: readonly string[], checked: boolean) {
    const next = new Set(enabled);
    for (const id of ids) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    setEnabled(next);
  }

  return (
    <form action={action} className="space-y-4 px-4 pb-4">
      <p className="text-sm text-[var(--color-charcoal)]">{t("dental.help")}</p>
      <fieldset disabled={pending} className="grid gap-x-6 sm:grid-cols-2">
        {Object.entries(CATALOG).map(([specialty, options]) => {
          const count = options.filter((id) => enabled.has(id)).length;
          const all = count === options.length;
          return (
            <details key={specialty} className="border-t border-[var(--color-border)] py-1">
              <summary className="cursor-pointer py-3 text-sm font-semibold">
                <span className="float-right pl-2 text-xs tabular-nums text-[var(--color-charcoal)]">{count} / {options.length}</span>
                {specialtyLabel(specialty, t)}
              </summary>
              <div className="mb-2 pl-4">
                {options.length > 1 && <button type="button" onClick={() => toggle(options, !all)}
                  className="min-h-11 text-sm font-semibold text-[var(--color-primary)]">
                  {t(all ? "dental.none" : "dental.all")}
                </button>}
                {options.map((id) => (
                  <label key={id} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                    <input type="checkbox" name="enabled" value={id} checked={enabled.has(id)}
                      onChange={(e) => toggle([id], e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
                    {treatmentLabel(id, t)}
                  </label>
                ))}
              </div>
            </details>
          );
        })}
      </fieldset>
      {state.error && <p role="alert" className="text-sm text-[var(--color-overdue)]">{state.error}</p>}
      <div className="max-w-xs"><SubmitButton pending={pending}>{t("dental.save")}</SubmitButton></div>
    </form>
  );
}
