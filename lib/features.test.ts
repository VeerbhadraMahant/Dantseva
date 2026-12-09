import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  logDemoBatchContacts,
  getDemoSnapshot,
  getDemoStore,
  invalidateDemoCache,
  getDemoContactStats,
  getDemoContacts,
  getDemoDeliveriesThisMonthCount,
  resetDemoStore,
} from "./demo-data";
import { addDays } from "./pregnancy";
import { todayInClinicTimezone, toISODate } from "./today";

beforeAll(() => resetDemoStore());
afterAll(() => resetDemoStore());

describe("FEATURE 1: Clinic Compliance & Macro Analytics", () => {
  it("calculates trimester counts, contact stats, and deliveries this month accurately", () => {
    const { rows } = getDemoSnapshot();
    expect(rows.length).toBeGreaterThan(0);

    const contactStats = getDemoContactStats();
    expect(contactStats.total).toBeGreaterThan(0);
    expect(contactStats.successRate).toBeGreaterThanOrEqual(0);
    expect(contactStats.successRate).toBeLessThanOrEqual(100);

    // Automated reminders never count as attempts, and only the last 30 days (IST) count.
    const all = getDemoContacts();
    const since = Date.parse(`${toISODate(addDays(todayInClinicTimezone(), -30))}T00:00:00+05:30`);
    const manual = all.filter((c) => c.outcome !== "automated_reminder" && Date.parse(c.createdAt) >= since);
    expect(contactStats.total).toBe(manual.length);
    expect(contactStats.reached).toBe(manual.filter((c) => c.outcome === "reached" || c.outcome === "will_visit").length);

    const deliveriesThisMonth = getDemoDeliveriesThisMonthCount();
    expect(deliveriesThisMonth).toBeGreaterThanOrEqual(0);
  });
});

describe("FEATURE 2: Batch Contact Logging in Call Queue", () => {
  it("logs batch contacts for active patients and skips closed/delivered patients", () => {
    // p3 is active; p2 is closed here (the demo seed no longer has a closed patient).
    getDemoStore().patients.find((p) => p.id === "p2-sunita-verma")!.status = "closed";
    invalidateDemoCache();
    const batchResult = logDemoBatchContacts(["p3-kavita-patel", "p2-sunita-verma"], "reached", "Batch follow-up");
    expect(batchResult.error).toBeNull();
    expect(batchResult.loggedCount).toBe(1);
    expect(batchResult.skippedCount).toBe(1);
  });

  it("handles empty batch gracefully", () => {
    const batchResult = logDemoBatchContacts([], "no_answer");
    expect(batchResult.error).toBeNull();
    expect(batchResult.loggedCount).toBe(0);
    expect(batchResult.skippedCount).toBe(0);
  });
});
