"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { applyDefaultOrthoSchedule } from "@/app/(app)/settings/actions";
import { showToast } from "@/components/Toaster";
import { buttonSecondary } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

export function RestoreDefaultsButton() {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <p className="text-[13px] text-[var(--color-charcoal)]">{t("settings.schedule.restoreHelp")}</p>
      <button
        type="button"
        disabled={pending}
        className={buttonSecondary}
        onClick={() => {
          if (!window.confirm(t("settings.schedule.restoreConfirm"))) return;
          startTransition(async () => {
            const result = await applyDefaultOrthoSchedule();
            setError(result.error);
            if (!result.error) {
              showToast(t("settings.schedule.restored"));
              router.refresh();
            }
          });
        }}
      >
        {t("settings.schedule.restore")}
      </button>
      {error && <p role="alert" className="text-[13px] text-[var(--color-overdue)]">{error}</p>}
    </div>
  );
}
