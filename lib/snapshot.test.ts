import { describe, it, expect, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/demo-data", () => ({ getDemoSnapshot: vi.fn() }));

import { daysOverdue, followUpPriority, type PatientRow } from "./snapshot";

const today = new Date(2026, 11, 9);

function row(patch: Partial<PatientRow> = {}): PatientRow {
  return {
    id: "p", name: "Synthetic", clinicPatientNo: null, dateOfBirth: null, sex: null, phone: null,
    guardianName: null, guardianPhone: null, contactPhone: null, status: "active", openCase: null,
    latestVisit: null, risk: "on_track", nextVisitDate: null, noAnswerStreak: 0, lastContact: null, openEvents: [],
    ...patch,
  };
}

describe("daysOverdue", () => {
  it("counts days past the next visit", () => {
    expect(daysOverdue(row({ nextVisitDate: "2026-12-01" }), today)).toBe(8);
  });
  it("is null when the next visit is today, ahead or unknown", () => {
    expect(daysOverdue(row({ nextVisitDate: "2026-12-09" }), today)).toBeNull();
    expect(daysOverdue(row({ nextVisitDate: "2026-12-20" }), today)).toBeNull();
    expect(daysOverdue(row(), today)).toBeNull();
  });
  it("takes the oldest overdue item, visit or scheduled event", () => {
    const events = [{ id: "e", name: "Retainer check, 1 month", kind: "visit", dueFrom: "2026-10-01", dueTo: "2026-10-15", status: "overdue" as const }];
    expect(daysOverdue(row({ nextVisitDate: "2026-12-01", openEvents: events }), today)).toBe(55);
  });
});

describe("followUpPriority", () => {
  it("sorts lost, then at risk, then overdue items, then the rest", () => {
    const lost = row({ risk: "lost", nextVisitDate: "2026-10-01" });
    const atRisk = row({ risk: "at_risk", nextVisitDate: "2026-11-25" });
    const overdue = row({ openEvents: [{ id: "e", name: "x", kind: "visit", dueFrom: "2026-11-01", dueTo: "2026-11-05", status: "overdue" }] });
    const fine = row();
    const order = [fine, overdue, atRisk, lost].sort((a, b) => followUpPriority(a) - followUpPriority(b));
    expect(order).toEqual([lost, atRisk, overdue, fine]);
  });
  it("puts the oldest next visit first within a tier, and an unbooked case last", () => {
    const older = row({ risk: "at_risk", nextVisitDate: "2026-11-01" });
    const newer = row({ risk: "at_risk", nextVisitDate: "2026-12-01" });
    const unbooked = row({ risk: "at_risk", nextVisitDate: null });
    const order = [unbooked, newer, older].sort((a, b) => followUpPriority(a) - followUpPriority(b));
    expect(order).toEqual([older, newer, unbooked]);
  });
});
