import { getLocale } from "@/lib/i18n/server";
import { messagesForAreas } from "@/lib/i18n/messages";
import { I18nProvider } from "@/lib/i18n/provider";

// The auth shell shows the Today preview, whose strings live in the landing area.
const AUTH_AREAS = ["common", "auth", "shell", "landing"] as const;

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <I18nProvider locale={locale} messages={messagesForAreas(locale, AUTH_AREAS)}>
      {children}
    </I18nProvider>
  );
}
