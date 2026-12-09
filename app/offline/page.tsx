import { WifiSlash } from "@phosphor-icons/react/dist/ssr";

import { getT } from "@/lib/i18n/server";

export default async function OfflinePage() {
  const { t } = await getT();
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 text-center">
      <div className="w-full max-w-sm rounded-[var(--radius-sections)] border border-[var(--color-border)] bg-white p-10">
        <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-ds-mist text-[var(--color-ds-ocean)]">
          <WifiSlash size={28} aria-hidden />
        </span>
        <h1 className="mb-2 text-[40px] font-semibold text-[var(--color-pc-ink)]">{t("shell.offlinePage.title")}</h1>
        <p className="text-[14px] text-[var(--color-charcoal)]">
          {t("shell.offlinePage.body")}
        </p>
      </div>
    </main>
  );
}
