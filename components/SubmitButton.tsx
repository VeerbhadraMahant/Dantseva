"use client";

import { useFormStatus } from "react-dom";
import { useT } from "@/lib/i18n/provider";

export function SubmitButton({ children, pending: actionPending }: { children: React.ReactNode; pending?: boolean }) {
  const { pending: formPending } = useFormStatus();
  const pending = actionPending ?? formPending;
  const t = useT();

  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-11 w-full rounded-full bg-[var(--color-ds-cyan)] px-4 text-[15px] font-semibold text-[var(--color-pc-ink)] transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-ds-cyan-hover)] disabled:cursor-wait disabled:opacity-60"
    >
      {pending ? t("common.saving") : children}
    </button>
  );
}
