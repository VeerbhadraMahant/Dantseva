import { getClinicSnapshot } from "@/lib/snapshot";
import { needsFollowUp } from "@/lib/followUp";
import { getT } from "@/lib/i18n/server";

/**
 * Cases needing follow-up for the Call queue nav item. Async server component:
 * render it inside <Suspense fallback={null}> so the nav never waits on the
 * snapshot queries. Styling reacts to the sidebar's `group/sb` data-collapsed
 * attribute (number pill when expanded, small dot on the icon when collapsed).
 */
export async function CallQueueBadge() {
  let count = 0;
  try {
    const { rows, caseRows } = await getClinicSnapshot();
    count = (caseRows ?? rows).filter(needsFollowUp).length;
  } catch {
    return null;
  }
  if (count <= 0) return null;
  const { t } = await getT();
  return (
    <span
      className="ml-auto flex min-w-5 items-center justify-center rounded-full bg-[var(--color-ds-cyan)] px-1.5 text-[11px] font-semibold leading-5 text-[var(--color-pc-ink)] group-data-[collapsed=true]/sb:absolute group-data-[collapsed=true]/sb:right-2 group-data-[collapsed=true]/sb:top-2 group-data-[collapsed=true]/sb:ml-0 group-data-[collapsed=true]/sb:h-2.5 group-data-[collapsed=true]/sb:w-2.5 group-data-[collapsed=true]/sb:min-w-0 group-data-[collapsed=true]/sb:p-0 group-data-[collapsed=true]/sb:ring-2 group-data-[collapsed=true]/sb:ring-[var(--color-background)]"
    >
      <span aria-hidden className="group-data-[collapsed=true]/sb:hidden">
        {count > 99 ? "99+" : count}
      </span>
      <span className="sr-only">
        {t("shell.callBadge.followUp", { count })}
      </span>
    </span>
  );
}
