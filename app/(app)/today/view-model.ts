import { daysOverdue, type PatientRow } from "@/lib/snapshot";
import { alignersRunningOut, ageOn, NEXT_VISIT_PHASES, waitingToStart } from "@/lib/ortho";
import { daysBetween, parseLocalDate } from "@/lib/format";
import { toISODate } from "@/lib/today";
import type { RowReason, RowStatus, SectionId, TodaySections, WorklistRow } from "@/components/today/types";

const byName = (a: WorklistRow, b: WorklistRow) => a.name.localeCompare(b.name);

function overdueReason(row: PatientRow, today: Date): RowReason {
  // A case that needs a next visit and has none is the point of this list, even if an old event is also overdue.
  const phase = row.openCase?.phase;
  if (!row.nextVisitDate && phase && NEXT_VISIT_PHASES.includes(phase)) return { code: "noVisitBooked" };
  const days = daysOverdue(row, today);
  if (days !== null) return { code: "daysLate", days };
  if (!row.nextVisitDate) return { code: "noVisitBooked" };
  return { code: "unreachable", count: row.noAnswerStreak };
}

function toRow(row: PatientRow, today: Date, reason: RowReason, section: SectionId): WorklistRow {
  const c = row.openCase!;
  const v = row.latestVisit;
  const status: RowStatus = row.risk === "lost" ? "lost" : row.risk === "at_risk" ? "atRisk" : section === "waiting" ? "waiting" : "due";
  return {
    id: row.id,
    name: row.name,
    age: ageOn(row.dateOfBirth, today),
    phone: row.contactPhone,
    status,
    phase: c.phase,
    appliance: c.applianceType,
    wire: v?.upperWire ?? v?.lowerWire ?? null,
    tray: c.applianceType === "clear_aligners" && v?.alignerTray != null ? { reached: v.alignerTray, total: c.alignerTotalTrays } : null,
    reason,
  };
}

/**
 * The Today worklist in five sections. A patient appears once, in the first section that claims
 * them: due today, overdue (at risk or lost, including an active case with no visit booked),
 * retention checks due, aligners running out, waiting to start.
 */
export function buildToday(rows: PatientRow[], today: Date, clinic: { waitingStartDays: number }): TodaySections {
  const todayIso = toISODate(today);
  const out: TodaySections = { dueToday: [], overdue: [], retentionDue: [], alignersOut: [], waiting: [] };
  const overdueKeys = new Map<string, [number, string]>();

  for (const row of rows) {
    const c = row.openCase;
    if (!c || row.status !== "active") continue;
    const v = row.latestVisit;
    const retention = row.openEvents.find((e) => e.kind === "visit" && e.status === "due");
    const running = c.applianceType === "clear_aligners" && c.phase === "active" && alignersRunningOut({
      trayReached: v?.alignerTray ?? null,
      trayChangeDays: c.trayChangeDays,
      lastVisitDate: v?.visitDate ?? null,
      traysInHand: v?.traysGivenThrough ?? c.alignerTotalTrays,
      nextVisitDate: row.nextVisitDate,
    });

    if (row.nextVisitDate === todayIso) out.dueToday.push(toRow(row, today, { code: "dueToday" }, "dueToday"));
    else if (row.risk !== "on_track") {
      out.overdue.push(toRow(row, today, overdueReason(row, today), "overdue"));
      overdueKeys.set(row.id, [row.risk === "at_risk" ? 0 : 1, row.nextVisitDate ?? "9999-12-31"]);
    } else if (retention) out.retentionDue.push(toRow(row, today, { code: "retention", name: retention.name }, "retentionDue"));
    else if (running) out.alignersOut.push(toRow(row, today, { code: "lastTray" }, "alignersOut"));
    else if (waitingToStart(c, today, clinic.waitingStartDays)) {
      const weeks = Math.floor(daysBetween(parseLocalDate(c.consultationDate ?? c.createdAt), today) / 7);
      out.waiting.push(toRow(row, today, { code: "waiting", weeks }, "waiting"));
    }
  }

  // At risk before lost, then the oldest next visit first; no booked visit sorts last in its tier.
  out.overdue.sort((a, b) => {
    const [ta, da] = overdueKeys.get(a.id)!;
    const [tb, db] = overdueKeys.get(b.id)!;
    return ta - tb || da.localeCompare(db) || byName(a, b);
  });
  for (const id of ["dueToday", "retentionDue", "alignersOut", "waiting"] as const) out[id].sort(byName);
  return out;
}
