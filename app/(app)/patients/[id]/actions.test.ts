import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.DANTSEVA_DEMO_STORE_PATH = `${process.env.TEMP ?? "/tmp"}/dantseva-actions-test-store.json`;
});
vi.mock("next/headers", () => ({ cookies: async () => ({}) }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("@/lib/auth", () => ({
  isDemoActive: () => true,
  getCurrentUser: async () => ({ clinicId: "clinic", userId: "user", role: "doctor" }),
}));
vi.mock("@/lib/i18n/server", () => ({ getT: async () => ({ t: (key: string) => key }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));

import { getDemoStore, resetDemoStore } from "@/lib/demo-data";
import { todayInClinicTimezone, toISODate } from "@/lib/today";
import { openCase, recordVisit, saveCase, updatePatient } from "./actions";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};
const today = () => toISODate(todayInClinicTimezone());
const inDays = (n: number) => {
  const d = todayInClinicTimezone();
  return toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};
const caseOf = (id: string) => getDemoStore().cases.find((c) => c.id === id)!;

beforeEach(() => resetDemoStore());

describe("recordVisit", () => {
  it("rejects a visit with no next date on an active case", async () => {
    const before = getDemoStore().visits.length;
    const r = await recordVisit("demo-p09", "demo-p09-c1", form({ visitType: "adjustment" }));
    expect(r.error).toBe("visits.error.nextVisitRequired");
    expect(getDemoStore().visits.length).toBe(before);
  });

  it("a start visit moves awaiting_start to active and sets the start date and the progress records event", async () => {
    expect(caseOf("demo-p06-c1").phase).toBe("awaiting_start");
    const r = await recordVisit("demo-p06", "demo-p06-c1", form({ visitType: "start", nextVisitDate: inDays(42) }));
    expect(r.error).toBeNull();
    const c = caseOf("demo-p06-c1");
    expect(c.phase).toBe("active");
    expect(c.startDate).toBe(today());
    expect(getDemoStore().careEvents.some((e) => e.caseId === c.id && e.templateItemId === "progress_records")).toBe(true);
  });

  it("a debond visit creates the retention events", async () => {
    const r = await recordVisit("demo-p09", "demo-p09-c1", form({ visitType: "debond", nextVisitDate: inDays(30) }));
    expect(r.error).toBeNull();
    const c = caseOf("demo-p09-c1");
    expect(c.phase).toBe("retention");
    expect(c.debondDate).toBe(today());
    const codes = getDemoStore().careEvents.filter((e) => e.caseId === c.id).map((e) => e.templateItemId);
    expect(codes).toEqual(expect.arrayContaining(["retention_1m", "retention_3m", "retention_6m", "final_records"]));
  });

  it("the same client request id records one visit", async () => {
    const id = "6f1f5c1e-1b3a-4f0e-9c1d-2b7d0a8e4c11";
    const fields = { visitType: "adjustment", nextVisitDate: inDays(42), clientRequestId: id, upperWire: "16x22 NiTi" };
    const before = getDemoStore().visits.length;
    expect((await recordVisit("demo-p09", "demo-p09-c1", form(fields))).error).toBeNull();
    expect((await recordVisit("demo-p09", "demo-p09-c1", form(fields))).error).toBeNull();
    expect(getDemoStore().visits.length).toBe(before + 1);
  });

  it("refuses a case that belongs to another patient, a future visit date and a closed case", async () => {
    expect((await recordVisit("demo-p10", "demo-p09-c1", form({ visitType: "adjustment", nextVisitDate: inDays(7) }))).error)
      .toBe("patientDetail.error.caseNotFound");
    expect((await recordVisit("demo-p09", "demo-p09-c1", form({ visitType: "adjustment", visitDate: inDays(3), nextVisitDate: inDays(30) }))).error)
      .toBe("visits.error.invalidDate");
    const closed = getDemoStore().cases.find((c) => c.phase === "completed")!;
    expect((await recordVisit(closed.patientId, closed.id, form({ visitType: "adjustment" }))).error).toBe("patientDetail.error.caseClosed");
  });
});

describe("openCase", () => {
  it("keeps a root canal and orthodontic visits independent, including when a case closes", async () => {
    const original = { ...caseOf("demo-p09-c1") };
    const dental = { specialty: "endodontics", treatment: "root_canal", teeth: "36" };
    const result = await openCase("demo-p09", form(dental));
    expect(result.error).toBeNull();
    const id = result.caseId!;
    expect(caseOf(id)).toMatchObject({ specialty: "endodontics", teeth: [36], applianceType: "none" });
    expect((await recordVisit("demo-p09", id, form({ visitType: "debond" }))).error).toBeTruthy();
    expect((await recordVisit("demo-p09", id, form({ visitType: "start", nextVisitDate: inDays(10) }))).error).toBeNull();
    expect(getDemoStore().careEvents.some((event) => event.caseId === id)).toBe(false);
    expect((await saveCase(id, caseOf(id).updatedAt, form({ ...dental, phase: "completed" }))).error).toBeNull();
    expect(caseOf(id).phase).toBe("completed");
    expect(caseOf(original.id)).toEqual(original);
  });

  it("rejects a treatment from a different specialty and invalid primary teeth", async () => {
    for (const treatment of ["root_canal", "crown"]) {
      const result = await openCase("demo-p09", form({ specialty: "prosthodontics", treatment, teeth: treatment === "crown" ? "56" : "36" }));
      expect(result.error).toBeTruthy();
    }
  });

  it("opens a case once the previous one is closed", async () => {
    const closed = getDemoStore().cases.find((c) => c.phase === "completed")!;
    const r = await openCase(closed.patientId, form({ applianceType: "clear_aligners", alignerTotalTrays: "24" }));
    expect(r.error).toBeNull();
    expect(getDemoStore().cases.filter((c) => c.patientId === closed.patientId && c.phase === "consultation")).toHaveLength(1);
  });
});

describe("saveCase and updatePatient", () => {
  it("saveCase maps a stale version to a message and saves with the current one", async () => {
    const c = caseOf("demo-p09-c1");
    expect((await saveCase(c.id, "2000-01-01T00:00:00.000Z", form({ recallWeeks: "8" }))).error).toBe("patientDetail.error.staleCase");
    expect((await saveCase(c.id, c.updatedAt, form({ recallWeeks: "8", problems: "crowding" }))).error).toBeNull();
    expect(caseOf(c.id).recallWeeks).toBe(8);
    expect(caseOf(c.id).problems).toEqual(["crowding"]);
  });

  it("updatePatient reads the lock from expectedUpdatedAt and maps stale_patient", async () => {
    const p = getDemoStore().patients.find((x) => x.id === "demo-p09")!;
    expect((await updatePatient(p.id, { error: null }, form({ name: p.name, expectedUpdatedAt: "2000-01-01T00:00:00.000Z" }))).error)
      .toBe("patientDetail.error.stale");
    expect((await updatePatient(p.id, { error: null }, form({ name: p.name, referredBy: "Dr. Synthetic" }))).error)
      .toBe("patientDetail.error.invalidInput");
    expect((await updatePatient(p.id, { error: null }, form({ referredBy: "Dr. Synthetic", expectedUpdatedAt: p.updatedAt }))).error).toBeNull();
    expect(getDemoStore().patients.find((x) => x.id === p.id)!.referredBy).toBe("Dr. Synthetic");
  });
});

