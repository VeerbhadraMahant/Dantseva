"use client";

import { useFormStatus } from "react-dom";
import { useT } from "@/lib/i18n/provider";

/** Cyan pill submit for the sign-in screens (SubmitButton stays the in-app primary). */
export function AuthSubmit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  const t = useT();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-12 w-full rounded-full bg-ds-cyan px-4 text-[16px] font-semibold text-[var(--color-pc-ink)] hover:bg-ds-cyan-hover disabled:cursor-wait disabled:opacity-60"
    >
      {pending ? t("common.saving") : children}
    </button>
  );
}
