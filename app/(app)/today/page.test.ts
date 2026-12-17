import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/demo-data", () => ({ getDemoSnapshot: vi.fn() }));

import type { CaseRow, LatestVisit, OpenEvent, PatientRow } from "@/lib/snapshot";
import { buildToday } from "./view-model";

const today = new Date(2026, 11, 9);
const clinic = { waitingStartDays: 30 };

const baseCase: CaseRow = {
  id: "c", phase: "active", applianceType: "metal_braces", alignerTotalTrays: null, trayChangeDays: 14, recallWeeks: 6,
  consultationDate: "2026-06-01", startDate: "2026-06-15", debondDate: null, createdAt: "2026-06-01",
};

function row(id: string, over: Partial<PatientRow> & { c?: Partial<CaseRow> | null; v?: Partial<LatestVisit> | null } = {}): PatientRow {
  const { c, v, ...rest } = over;
  const openCase = c === null ? null : { ...baseCase, id: `${id}-c`, ...c };
  const latestVisit = v === null ? null : {
    id: `${id}-v`, caseId: `${id}-c`, visitDate: "2026-11-20", visitType: "adjustment" as const, upperWire: "16x22 NiTi", lowerWire: null,
    alignerTray: null, traysGivenThrough: null, nextVisitDate: rest.nextVisitDate ?? null, ...v,
  };
  return {
    id, name: id, clinicPatientNo: null, dateOfBirth: "2000-01-01", sex: null, phone: "9000000000", guardianName: null,
    guardianPhone: null, contactPhone: "9000000000", status: "active", openCase, latestVisit, risk: "on_track",
    nextVisitDate: null, noAnswerStreak: 0, lastContact: null, openEvents: [], ...rest,
  };
}

const retention: OpenEvent = { id: "e", name: "Retainer check, 3 months", kind: "visit", dueFrom: "2026-12-01", dueTo: "2026-12-20", status: "due" };
const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

describe("buildToday", () => {
  const rows = [
    row("due", { nextVisitDate: "2026-12-09" }),
    row("lost", { risk: "lost", nextVisitDate: "2026-10-01" }),
    row("risk-old", { risk: "at_risk", nextVisitDate: "2026-11-20" }),
    row("risk-new", { risk: "at_risk", nextVisitDate: "2026-12-01" }),
    row("no-visit", { risk: "at_risk", nextVisitDate: null }),
    row("ret", { c: { phase: "retention", debondDate: "2026-09-10" }, openEvents: [retention] }),
    row("aligner", {
      c: { applianceType: "clear_aligners", alignerTotalTrays: 30, trayChangeDays: 14 },
      v: { visitDate: "2026-11-25", alignerTray: 10, traysGivenThrough: 11 }, nextVisitDate: "2026-12-30",
    }),
    row("wait", { c: { phase: "records", startDate: null, consultationDate: "2026-10-20" } }),
  ];
  const s = buildToday(rows, today, clinic);

  it("fills each of the five sections", () => {
    expect(ids(s.dueToday)).toEqual(["due"]);
    expect(ids(s.retentionDue)).toEqual(["ret"]);
    expect(ids(s.alignersOut)).toEqual(["aligner"]);
    expect(ids(s.waiting)).toEqual(["wait"]);
  });

  it("orders overdue at risk before lost, oldest visit first, no visit last in its tier", () => {
    expect(ids(s.overdue)).toEqual(["risk-old", "risk-new", "no-visit", "lost"]);
  });

  it("shows an active case with no booked visit as at risk in overdue", () => {
    const r = s.overdue.find((x) => x.id === "no-visit")!;
    expect(r.status).toBe("atRisk");
    expect(r.reason).toEqual({ code: "noVisitBooked" });
  });

  it("reports no visit booked even when an old scheduled event is also overdue", () => {
    const late: OpenEvent = { ...retention, dueTo: "2026-11-01", status: "overdue" };
    const r = buildToday([row("both-late", { risk: "at_risk", nextVisitDate: null, openEvents: [late] })], today, clinic);
    expect(r.overdue[0].reason).toEqual({ code: "noVisitBooked" });
  });

  it("shows a case once, in the first section that claims it", () => {
    const both = row("both", { nextVisitDate: "2026-12-09", risk: "at_risk", openEvents: [retention] });
    const r = buildToday([both], today, clinic);
    expect(Object.values(r).flat()).toHaveLength(1);
    expect(ids(r.dueToday)).toEqual(["both"]);
  });

  it("orders overdue treatments independently when a patient has several open cases", () => {
    const r = buildToday([
      row("same", { c: { id: "first", specialty: "general", treatment: "filling", teeth: [55] }, risk: "lost", nextVisitDate: "2026-10-01" }),
      row("other", { risk: "at_risk", nextVisitDate: "2026-11-25" }),
      row("same", { c: { id: "second", specialty: "endodontics", treatment: "root_canal", teeth: [36] }, risk: "at_risk", nextVisitDate: "2026-11-20" }),
    ], today, clinic);
    expect(r.overdue.map((item) => item.caseId)).toEqual(["second", "other-c", "first"]);
    expect(r.overdue[0]).toMatchObject({ specialty: "endodontics", teeth: [36], appliance: null, wire: null, tray: null });
    expect(r.overdue[1]).toMatchObject({ appliance: "metal_braces", wire: "16x22 NiTi" });
  });

  it("skips patients without an open case or who are not active", () => {
    const r = buildToday([row("closed", { c: null }), row("paused", { status: "transferred", nextVisitDate: "2026-12-09" })], today, clinic);
    expect(Object.values(r).flat()).toHaveLength(0);
  });

  it("uses the contact number and age on the row", () => {
    expect(s.dueToday[0]).toMatchObject({ phone: "9000000000", age: 26 });
  });
});
