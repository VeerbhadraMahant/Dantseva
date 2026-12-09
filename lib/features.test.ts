import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  logDemoBatchContacts,
  getDemoSnapshot,
  getDemoStore,
  invalidateDemoCache,
  getDemoContactStats,
  getDemoContacts,
  resetDemoStore,
} from "./demo-data";
import { todayInClinicTimezone, toISODate } from "./today";

beforeAll(() => resetDemoStore());
afterAll(() => resetDemoStore());

describe("FEATURE 1: Clinic Compliance & Macro Analytics", () => {
  it("calculates contact stats accurately", () => {
    const { rows } = getDemoSnapshot();
    expect(rows.length).toBeGreaterThan(0);

    const contactStats = getDemoContactStats();
    expect(contactStats.total).toBeGreaterThan(0);
    expect(contactStats.successRate).toBeGreaterThanOrEqual(0);
    expect(contactStats.successRate).toBeLessThanOrEqual(100);

    // Automated reminders never count as attempts, and only the last 30 days (IST) count.
    const all = getDemoContacts();
    const since = Date.parse(`${toISODate(new Date(todayInClinicTimezone().getFullYear(), todayInClinicTimezone().getMonth(), todayInClinicTimezone().getDate() - 30))}T00:00:00+05:30`);
    const manual = all.filter((c) => c.outcome !== "automated_reminder" && Date.parse(c.createdAt) >= since);
    expect(contactStats.total).toBe(manual.length);
    expect(contactStats.reached).toBe(manual.filter((c) => c.outcome === "reached" || c.outcome === "will_visit").length);
  });
});

describe("FEATURE 2: Batch Contact Logging in Call Queue", () => {
  it("logs batch contacts for active patients and skips patients who are not active", () => {
    const [active, closed] = getDemoStore().patients;
    closed.status = "closed";
    invalidateDemoCache();
    const batchResult = logDemoBatchContacts([active.id, closed.id], "reached", "Batch follow-up");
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
