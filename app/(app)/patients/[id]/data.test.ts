import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadCaseData, selectCase } from "./data";

const demo = vi.hoisted(() => ({ getDemoSnapshot: vi.fn(), getDemoPatientDetail: vi.fn() }));
vi.mock("@/lib/demo-data", () => ({ ...demo, demoVisitsToRecords: (visits: unknown[]) => visits }));

beforeEach(() => {
  demo.getDemoPatientDetail.mockReturnValue({
    patient: { id: "p" },
    cases: [
      { id: "a", specialty: "endodontics", teeth: [36], phase: "active" },
      { id: "b", specialty: "prosthodontics", teeth: [36], phase: "active" },
      { id: "c", phase: "completed" },
    ],
    visits: [{ case_id: "b", notes: "Crown" }, { case_id: "a", notes: "Canal" }, { case_id: "c", notes: "Debond" }],
    careEvents: [{ case_id: "c", name: "Final records" }],
  });
  demo.getDemoSnapshot.mockReturnValue({
    caseRows: [
      { id: "p", openCase: { id: "a" }, risk: "on_track", nextVisitDate: "2027-01-15" },
      { id: "p", openCase: { id: "b" }, risk: "at_risk", nextVisitDate: "2026-11-01" },
    ],
  });
});

describe("case history", () => {
  it("keeps two treatments on one tooth separate and closed history readable", async () => {
    const data = await loadCaseData("p", null);
    if (!data || data === "unavailable") throw new Error("Expected patient data");
    expect(selectCase(data.cases)).toMatchObject({
      record: { id: "b" }, visits: [{ notes: "Crown" }], followUp: { risk: "at_risk", nextVisitDate: "2026-11-01" },
    });
    expect(selectCase(data.cases, "a")).toMatchObject({
      visits: [{ notes: "Canal" }], followUp: { risk: "on_track", nextVisitDate: "2027-01-15" }, careEvents: [],
    });
    expect(selectCase(data.cases, "c")).toMatchObject({
      visits: [{ notes: "Debond" }], followUp: null, careEvents: [{ name: "Final records" }],
    });
    expect(selectCase(data.cases, "foreign")).toBeUndefined();
    expect(selectCase(data.cases, ["a", "b"])).toBeUndefined();
  });

  it("refuses to show a partial record when an open case has no risk data", async () => {
    demo.getDemoSnapshot.mockReturnValue({ caseRows: [] });
    expect(await loadCaseData("p", null)).toBe("unavailable");
  });
});
