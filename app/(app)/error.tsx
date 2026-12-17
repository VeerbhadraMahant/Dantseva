"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n/provider";
import { buttonPrimary, buttonSecondary, card, pageBody } from "@/components/ui";

export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const t = useT();
  useEffect(() => console.error(error), [error]);
  return (
    <div className={pageBody}>
      <div role="alert" className={`${card} space-y-4 p-6`}>
        <h1 className="text-[18px] font-semibold">{t("common.error")}</h1>
        <p className="text-[14px] text-[var(--color-charcoal)]">{t("common.error.pageLoad")}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={retry} className={buttonPrimary}>{t("common.retry")}</button>
          <Link href="/today" className={buttonSecondary}>{t("shell.nav.today")}</Link>
        </div>
      </div>
    </div>
  );
}
