"use client";

import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MagnifyingGlass, CaretUp, CaretDown } from "@phosphor-icons/react";
import { Tag, th, td, card, chipClass, chipCountClass, type Tone } from "@/components/ui";
import { isAtRisk, isLost } from "@/lib/followUp";
import { KNOWN_APPLIANCES, type CasePhase } from "@/lib/ortho";
import type { FollowUpRisk } from "@/lib/supabase/enums";
import { PAGE_SIZE, nextLimit, remainingCount } from "@/lib/paging";
import { useT } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/messages";

export interface PatientListRow {
  id: string;
  name: string;
  clinicNo: string | null;
  age: number | null;
  contact: string | null;
  /** Phase of the open case; null when the patient has none. */
  phase: CasePhase | null;
  appliance: string | null;
  nextVisit: string | null;
  nextVisitLabel: string;
  risk: FollowUpRisk;
  overdueCount: number;
  isOverdue: boolean;
  isDue: boolean;
  isWaiting: boolean;
  /** IST date the open case was created. */
  createdAt: string | null;
  isNew: boolean;
}

export type PatientFilter = "all" | "due" | "overdue" | "at_risk" | "lost" | "active" | "retention" | "waiting" | "closed";

const FILTERS: { id: PatientFilter; label: MessageKey; test: (r: PatientListRow) => boolean }[] = [
  { id: "all", label: "patients.filter.all", test: () => true },
  { id: "due", label: "patients.filter.due", test: (r) => r.isDue },
  { id: "overdue", label: "patients.filter.overdue", test: (r) => r.isOverdue },
  { id: "at_risk", label: "patients.filter.atRisk", test: (r) => isAtRisk(r.risk) },
  { id: "lost", label: "patients.filter.lost", test: (r) => isLost(r.risk) },
  { id: "active", label: "patients.filter.active", test: (r) => r.phase === "active" },
  { id: "retention", label: "patients.filter.retention", test: (r) => r.phase === "retention" },
  { id: "waiting", label: "patients.filter.waiting", test: (r) => r.isWaiting },
  { id: "closed", label: "patients.filter.closed", test: (r) => r.phase === null },
];

type SortKey = "name" | "next" | "recent";

const RISK: Record<FollowUpRisk, { tone: Tone; label: MessageKey }> = {
  on_track: { tone: "ok", label: "patients.risk.onTrack" },
  at_risk: { tone: "warning", label: "patients.risk.atRisk" },
  lost: { tone: "critical", label: "patients.risk.lost" },
};

function compare(a: PatientListRow, b: PatientListRow, key: SortKey): number {
  const nullsLast = (x: string | null, y: string | null) => {
    if (x === y) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    return x < y ? -1 : 1;
  };
  switch (key) {
    case "name":
      return a.name.localeCompare(b.name);
    case "next":
      return nullsLast(a.nextVisit, b.nextVisit);
    case "recent":
      return (a.createdAt ?? "").localeCompare(b.createdAt ?? "");
  }
}

const PatientRow = memo(function PatientRow({
  r,
  onOpen,
  onHover,
}: {
  r: PatientListRow;
  onOpen: (id: string) => void;
  onHover: (id: string) => void;
}) {
  const t = useT();
  const known = r.appliance !== null && (KNOWN_APPLIANCES as readonly string[]).includes(r.appliance);
  const appliance = r.appliance === null ? null : known ? t(`patients.appliance.${r.appliance}` as MessageKey) : r.appliance;
  return (
    <tr
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) return;
        onOpen(r.id);
      }}
      onMouseEnter={() => onHover(r.id)}
      className="cursor-pointer hover:bg-[var(--color-surface-1)]"
    >
      <td className={td}>
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-ds-mist)] sm:flex text-[12px] font-semibold text-[var(--color-pc-ink)]"
          >
            {r.name
              .split(/\s+/)
              .map((p) => p[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Link href={`/patients/${r.id}`} prefetch={true} className="inline-flex min-h-6 min-w-11 items-center font-semibold hover:underline">
                {r.name}
              </Link>
              {r.isNew && (
                <span className="rounded-full bg-[var(--color-on-track-surface)] px-2 text-[12px] font-medium leading-5 text-[var(--color-on-track)]">
                  {t("patients.table.new")}
                </span>
              )}
            </div>
            {r.clinicNo && <span className="num mt-0.5 block whitespace-nowrap text-[12px] text-[var(--color-charcoal)]">#{r.clinicNo}</span>}
          </div>
        </div>
      </td>
      <td className={`${td} num hidden whitespace-nowrap sm:table-cell`}>{r.age ?? "—"}</td>
      <td className={`${td} num hidden whitespace-nowrap md:table-cell`}>{r.contact ?? "—"}</td>
      <td className={td}>
        {r.phase ? (
          <div className="flex flex-col items-start gap-1">
            <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[var(--color-ds-mist)] px-2.5 text-[12px] font-semibold leading-5 text-[var(--color-pc-ink)]">
              {t(`patients.phase.${r.phase}` as MessageKey)}
            </span>
            <span className="text-[12px] text-[var(--color-charcoal)]">{appliance}</span>
          </div>
        ) : (
          <span className="text-[13px] text-[var(--color-charcoal)]">{t("patients.table.noCase")}</span>
        )}
      </td>
      <td className={`${td} num hidden whitespace-nowrap lg:table-cell`}>{r.nextVisitLabel}</td>
      <td className={td}>
        <div className="flex flex-wrap gap-1">
          <Tag tone={RISK[r.risk].tone}>{t(RISK[r.risk].label)}</Tag>
          {r.overdueCount > 0 && <Tag tone="warning">{t("patients.table.overdueCount", { count: r.overdueCount })}</Tag>}
        </div>
      </td>
    </tr>
  );
});

export function PatientTable({ rows, initialFilter }: { rows: PatientListRow[]; initialFilter: PatientFilter }) {
  const t = useT();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PatientFilter>(initialFilter);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "recent", dir: -1 });

  const [limitState, setLimitState] = useState({ key: "", limit: PAGE_SIZE });

  const openPatient = useCallback((id: string) => router.push(`/patients/${id}`), [router]);
  const prefetchPatient = useCallback((id: string) => router.prefetch(`/patients/${id}`), [router]);

  // Input/chips/sort stay instant; the heavy filtered list follows deferred values.
  const deferredQuery = useDeferredValue(query);
  const deferredFilter = useDeferredValue(filter);
  const deferredSort = useDeferredValue(sort);
  const isStale = deferredQuery !== query || deferredFilter !== filter || deferredSort !== sort;

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.id, rows.filter(f.test).length])), [rows]);

  const visible = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    const test = FILTERS.find((f) => f.id === deferredFilter)?.test ?? (() => true);
    return rows
      .filter(test)
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          (digits.length >= 3 && (r.contact ?? "").includes(digits)) ||
          (r.clinicNo ?? "").toLowerCase().includes(q)
      )
      .sort((a, b) =>
        // Patients with no next visit stay last in both directions.
        deferredSort.key === "next" && (a.nextVisit === null || b.nextVisit === null)
          ? compare(a, b, "next")
          : compare(a, b, deferredSort.key) * deferredSort.dir);
  }, [rows, deferredQuery, deferredFilter, deferredSort]);

  // Reset paging whenever the (deferred) search or filter changes.
  const resetKey = `${deferredFilter}\u0000${deferredQuery}`;
  if (limitState.key !== resetKey) setLimitState({ key: resetKey, limit: PAGE_SIZE });
  const limit = limitState.key === resetKey ? limitState.limit : PAGE_SIZE;
  const shown = useMemo(() => visible.slice(0, limit), [visible, limit]);
  const remaining = remainingCount(visible.length, limit);

  const sortHeader = (key: SortKey, label: string, className = "") => (
    <th className={`${th} ${className}`} aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        className="inline-flex items-center gap-1 rounded-md hover:text-[var(--color-foreground)]"
        onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))}
      >
        {label}
        {sort.key === key && (sort.dir === 1 ? <CaretUp size={10} weight="bold" /> : <CaretDown size={10} weight="bold" />)}
      </button>
    </th>
  );

  return (
    <div className={`overflow-hidden ${card}`}>
      <div className="space-y-3 p-4">
        <label className="flex min-h-11 w-full max-w-md items-center gap-2 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-background)] px-4 focus-within:border-[var(--color-ds-ocean)]">
          <MagnifyingGlass size={16} className="text-[var(--color-charcoal)]" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("patients.table.searchPlaceholder")}
            aria-label={t("patients.table.searchLabel")}
            className="min-h-10 flex-1 border-0 bg-transparent text-[14px] shadow-none outline-none"
          />
        </label>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label={t("patients.table.filterLabel")}>
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={chipClass(filter === f.id)}
            >
              {t(f.label)} <span className={chipCountClass(filter === f.id)}>{counts[f.id]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={`overflow-x-auto transition-opacity ${isStale ? "opacity-60" : ""}`} aria-busy={isStale}>
        <table className="w-full text-[14px]">
          <thead>
            <tr>
              {sortHeader("name", t("patients.table.colPatient"))}
              <th className={`${th} hidden sm:table-cell`}>{t("patients.table.colAge")}</th>
              <th className={`${th} hidden md:table-cell`}>{t("patients.table.colContact")}</th>
              <th className={th}>{t("patients.table.colCase")}</th>
              {sortHeader("next", t("patients.table.colNextVisit"), "hidden lg:table-cell")}
              <th className={th}>{t("patients.table.colStatus")}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <PatientRow key={r.id} r={r} onOpen={openPatient} onHover={prefetchPatient} />
            ))}
          </tbody>
        </table>
        {visible.length === 0 && (
          <p className="px-3 py-8 text-center text-[13px] text-[var(--color-charcoal)]">
            {rows.length === 0 ? t("patients.table.emptyNone") : t("patients.table.emptyNoMatch")}
          </p>
        )}
      </div>
      {remaining > 0 && (
        <div className="px-4 pb-2 text-center">
          <button
            type="button"
            onClick={() => setLimitState((s) => ({ ...s, limit: nextLimit(s.limit, visible.length) }))}
            className="min-h-11 rounded-full border border-[var(--color-border)] bg-[var(--color-background)] px-4 text-[13px] font-medium hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          >
            {t("patients.table.showMore", { count: remaining })}
          </button>
        </div>
      )}
      <p className="num px-4 py-3 text-[12px] text-[var(--color-charcoal)]" aria-live="polite">
        {visible.length !== rows.length
          ? t("patients.table.showingMatching", { shown: shown.length, visible: visible.length, total: rows.length })
          : t("patients.table.showing", { shown: shown.length, visible: visible.length })}
      </p>
    </div>
  );
}
