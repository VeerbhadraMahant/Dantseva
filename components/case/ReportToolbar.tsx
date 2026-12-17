"use client";

import { useState } from "react";
import Link from "next/link";
import { Printer, ShareNetwork, ArrowLeft } from "@phosphor-icons/react";
import { useT } from "@/lib/i18n/provider";

export function ReportToolbar({ backHref }: { backHref: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState(false);

  async function share() {
    try {
      setShareError(false);
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setShareError(true);
    }
  }

  const action =
    "inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors cursor-pointer";

  return (
    <>
      <div className="mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={backHref}
          className="inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-[var(--color-primary)] hover:underline"
        >
          <ArrowLeft size={16} weight="bold" aria-hidden />
          {t("reports.case.back")}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={share} className={`${action} border border-[var(--color-border)] bg-[var(--color-background)]`}>
            <ShareNetwork size={16} aria-hidden />
            {copied ? t("reports.case.linkCopied") : t("reports.case.shareLink")}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className={`${action} bg-[var(--color-ds-cyan)] text-[var(--color-pc-ink)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-ds-cyan-hover)]`}
          >
            <Printer size={16} weight="bold" aria-hidden />
            {t("reports.case.print")}
          </button>
        </div>
      </div>
      {shareError && (
        <p role="alert" className="mx-auto mb-3 max-w-4xl text-[13px] print:hidden">
          {t("reports.case.copyFailed")}
        </p>
      )}
    </>
  );
}
