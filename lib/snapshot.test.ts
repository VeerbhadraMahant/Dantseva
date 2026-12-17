import { describe, it, expect, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/demo-data", () => ({ getDemoSnapshot: vi.fn() }));
vi.mock("@/lib/auth", () => ({ isDemoActive: () => false }));

import { createClient } from "@/lib/supabase/server";
import { daysOverdue, followUpPriority, getClinicSnapshot, type PatientRow } from "./snapshot";
import { compareTreatmentRisk } from "./snapshotRows";
import { CLINICAL_UNAVAILABLE } from "./clinicalRead";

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

describe("concurrent treatment snapshots", () => {
  it("breaks risk ties by appointment, unbooked last, then case ID", () => {
    const treatment = (id: string, nextVisitDate: string | null) => ({ openCase: { id }, nextVisitDate, risk: "on_track" as const });
    const rows = [treatment("a", null), treatment("b", "2026-12-15"), treatment("c", "2026-12-12"), treatment("d", "2026-12-12")];
    expect(rows.sort(compareTreatmentRisk).map((r) => r.openCase.id)).toEqual(["c", "d", "b", "a"]);
  });

  it("joins events, visits and risk by case, retains unassigned patients and refuses incomplete data", async () => {
    const cases = ["a", "b"].map((id) => ({ id, patient_id: "p", created_at: "2026-12-01T00:00:00Z" }));
    const visits = cases.map(({ id }) => ({ id: "v" + id, patient_id: "p", case_id: id, next_visit_date: id === "a" ? "2026-12-12" : "2026-10-01" }));
    const risks = visits.map((v) => ({ ...v, row_id: "c-" + v.case_id, risk: v.case_id === "a" ? "on_track" : "lost" }));
    const tables: Record<string, unknown[]> = {
      patients: [{ id: "p", name: "Patient" }, { id: "q", name: "Unassigned" }],
      cases,
      latest_visits: visits,
      case_followup_risk: [...risks, { row_id: "p-q", patient_id: "q", case_id: null, next_visit_date: null, risk: "on_track" }],
      care_event_status: [{ id: "e", patient_id: "p", case_id: "a", status: "due" }],
      patient_contact_summary: [],
    };
    const from = (table: string) => ({
      select() { return this; }, not() { return this; }, in() { return this; }, or() { return this; }, order() { return this; },
      limit() { return Promise.resolve({ data: tables[table], error: null }); },
      single() { return Promise.resolve({ data: { name: "Clinic" }, error: null }); },
    });
    vi.mocked(createClient).mockResolvedValue({ from } as unknown as Awaited<ReturnType<typeof createClient>>);
    const { rows, caseRows } = await getClinicSnapshot();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ id: "p", openCase: { id: "b" }, latestVisit: { id: "vb" }, risk: "lost", openEvents: [] });
    expect(rows[1]).toMatchObject({ id: "q", openCase: null, risk: "on_track" });
    expect(caseRows).toHaveLength(3);
    expect(caseRows?.find((r) => r.openCase?.id === "a")).toMatchObject({ latestVisit: { id: "va" }, openEvents: [{ id: "e" }] });
    tables.case_followup_risk.shift();
    await expect(getClinicSnapshot()).rejects.toThrow(CLINICAL_UNAVAILABLE);
  });
});
