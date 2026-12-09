import type { MessageKey } from "@/lib/i18n/messages";
import type { RowStatus } from "./types";

type BadgeTone = "overdue" | "risk" | "delivered";

const TONE: Record<BadgeTone, string> = {
  overdue: "bg-pc-overdue-soft text-pc-overdue",
  risk: "bg-pc-risk-soft text-pc-risk",
  delivered: "bg-pc-delivered-soft text-pc-delivered",
};

const DOT: Record<BadgeTone, string> = {
  overdue: "bg-pc-overdue",
  risk: "bg-pc-risk",
  delivered: "bg-pc-delivered",
};

/** `label` is a message key: translate with t(label) in the consuming component. */
export const STATUS_BADGE: Record<RowStatus, { tone: BadgeTone; label: MessageKey }> = {
  due: { tone: "delivered", label: "today.status.due" },
  atRisk: { tone: "risk", label: "today.status.atRisk" },
  lost: { tone: "overdue", label: "today.status.lost" },
  waiting: { tone: "delivered", label: "today.status.waiting" },
};

/** Colour is never the only signal: every badge carries a text label. */
export function Badge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex max-w-full shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium leading-5 ${TONE[tone]}`}
    >
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${DOT[tone]}`} />
      {children}
    </span>
  );
}
