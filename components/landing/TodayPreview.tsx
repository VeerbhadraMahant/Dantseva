import { getT } from "@/lib/i18n/server";
import { TodayPreviewView } from "./TodayPreviewView";

/** Server wrapper: the landing page renders this; the client AuthShell renders TodayPreviewView with useT(). */
export async function TodayPreview({ variant }: { variant: "full" | "compact" }) {
  const { t, locale } = await getT();
  return <TodayPreviewView variant={variant} t={t} locale={locale} />;
}
