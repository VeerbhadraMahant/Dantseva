import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/messages";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { PhoneCall, UserPlus } from "@phosphor-icons/react/dist/ssr";

const ACTIONS = [
  { href: "/patients/new", label: "today.quick.register", caption: "today.quick.registerCaption", Icon: UserPlus },
  { href: "/calls", label: "today.quick.calls", caption: "today.quick.callsCaption", Icon: PhoneCall },
] as const satisfies readonly { href: string; label: MessageKey; caption: MessageKey; Icon: unknown }[];

/** Shortcut pills: icon plus a one-word caption; the full label is the accessible name and tooltip. */
export async function QuickActions() {
  const { t } = await getT();
  return (
    <nav aria-label={t("today.quick.label")} className="flex flex-wrap gap-3">
      {ACTIONS.map(({ href, label, caption, Icon }, i) => (
        <Link
          key={href}
          href={href}
          aria-label={t(label)}
          title={t(label)}
          data-pressable
          className={`flex-1 ${i === 0 ? buttonPrimary : buttonSecondary}`}
        >
          <Icon size={20} aria-hidden />
          <span aria-hidden>{t(caption)}</span>
        </Link>
      ))}
    </nav>
  );
}
