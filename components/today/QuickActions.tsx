import Link from "next/link";
import { getT } from "@/lib/i18n/server";
import { buttonSecondary } from "@/components/ui";
import { UserPlus } from "@phosphor-icons/react/dist/ssr";

/** The hero already links to the call queue, so the only shortcut left is registering a patient. */
export async function QuickActions() {
  const { t } = await getT();
  return (
    <nav aria-label={t("today.quick.label")}>
      <Link href="/patients/new" data-pressable className={buttonSecondary}>
        <UserPlus size={18} aria-hidden />
        {t("today.quick.register")}
      </Link>
    </nav>
  );
}
