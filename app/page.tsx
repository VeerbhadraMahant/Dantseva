import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("landing.meta.title"), description: t("landing.meta.description") };
}

export default async function LandingPage() {
  const { t } = await getT();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-[40px] font-bold tracking-tight">Dantseva</h1>
      <p className="max-w-md text-[16px]">{t("landing.tagline")}</p>
      <div className="flex gap-3">
        <Link href="/login" className="rounded-full border border-current px-6 py-3 font-semibold">
          {t("landing.cta.signIn")}
        </Link>
        <Link href="/signup" className="rounded-full bg-[#3e2a5c] px-6 py-3 font-semibold text-white">
          {t("landing.cta.create")}
        </Link>
      </div>
    </main>
  );
}
