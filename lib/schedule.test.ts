import { describe, expect, it } from "vitest";
import { DEFAULT_ORTHO_SCHEDULE, generateCaseSchedule, type ScheduleTemplateItem } from "./schedule";

const template: ScheduleTemplateItem[] = DEFAULT_ORTHO_SCHEDULE.map((i) => ({ ...i, id: i.code }));
const today = new Date(2026, 11, 9);
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const none = new Set<string>();

describe("generateCaseSchedule", () => {
  it("generates only progress records from a start date", () => {
    const ev = generateCaseSchedule({ startDate: "2026-01-01", debondDate: null }, template, none, today);
    expect(ev.map((e) => e.templateItemId)).toEqual(["progress_records"]);
    expect(iso(ev[0].dueFrom)).toBe("2026-10-28");
    expect(iso(ev[0].dueTo)).toBe("2027-01-26");
    expect(ev[0].skippedReason).toBeNull();
  });

  it("generates retention items and final records from a debond date", () => {
    const ev = generateCaseSchedule({ startDate: null, debondDate: "2026-12-01" }, template, none, today);
    expect(ev.map((e) => e.templateItemId)).toEqual([
      "final_records", "retention_1m", "retention_3m", "retention_6m", "retention_12m", "retention_24m",
    ]);
    const m1 = ev.find((e) => e.templateItemId === "retention_1m")!;
    expect(iso(m1.dueFrom)).toBe("2026-12-29");
    expect(iso(m1.dueTo)).toBe("2027-01-12");
  });

  it("skips items whose window already ended", () => {
    const ev = generateCaseSchedule({ startDate: null, debondDate: "2024-01-01" }, template, none, today);
    const by = Object.fromEntries(ev.map((e) => [e.templateItemId, e]));
    for (const id of ["final_records", "retention_1m", "retention_3m", "retention_6m", "retention_12m", "retention_24m"]) {
      expect(by[id].skippedReason).toBe("past_at_generation");
    }
    expect(iso(by.retention_24m.dueFrom)).toBe("2025-12-24");
    expect(iso(by.retention_24m.dueTo)).toBe("2026-01-14");
  });

  it("does not regenerate existing items", () => {
    const ev = generateCaseSchedule({ startDate: "2026-01-01", debondDate: null }, template, new Set(["progress_records"]), today);
    expect(ev).toEqual([]);
  });
});
