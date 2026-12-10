/** The five Today groups and their status-dot colours (dot always sits beside a text label). */
export const GROUPS = [
  { id: "due", dot: "bg-[var(--color-pc-delivered)]" },
  { id: "overdue", dot: "bg-[var(--color-pc-overdue)]" },
  { id: "retention", dot: "bg-[var(--color-pc-active)]" },
  { id: "aligners", dot: "bg-[var(--color-pc-risk)]" },
  { id: "waiting", dot: "bg-[var(--color-ds-ocean)]" },
] as const;

export type GroupId = (typeof GROUPS)[number]["id"];
