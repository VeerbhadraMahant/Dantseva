import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";

vi.hoisted(() => {
  process.env.DANTSEVA_DEMO_STORE_PATH = `${process.env.TEMP ?? "/tmp"}/dantseva-registration-test-store.json`;
});

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/auth", () => ({ isDemoActive: () => true, getCurrentUser: vi.fn() }));
vi.mock("@/lib/i18n/server", async () => {
  const { makeTranslator } = await import("@/lib/i18n/translate");
  return { getT: async () => ({ t: makeTranslator("en"), locale: "en" }) };
});

import { createPatient } from "./actions";
import { getDemoStore, resetDemoStore } from "@/lib/demo-data";
import { todayInClinicTimezone, toISODate } from "@/lib/today";

beforeAll(() => resetDemoStore());
afterAll(() => resetDemoStore());

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};
const iso = (offset: number) => {
  const t = todayInClinicTimezone();
  return toISODate(new Date(t.getFullYear(), t.getMonth(), t.getDate() + offset));
};

/** createPatient redirects on success; the redirect surfaces as a thrown NEXT_REDIRECT carrying the new id. */
async function register(fields: Record<string, string>) {
  try {
    return { result: await createPatient({ error: null }, form(fields)), id: null };
  } catch (e) {
    const m = /^NEXT_REDIRECT:\/patients\/(.+)$/.exec((e as Error).message);
    if (!m) throw e;
    return { result: null, id: m[1] };
  }
}

describe("createPatient (demo)", () => {
  it("registers a dental treatment without braces and preserves mixed dentition", async () => {
    const fd = form({ name: "Dental Test", specialty: "pedodontics", treatment: "space_maintainer", teeth: "75" });
    fd.append("teeth", "36");
    await expect(createPatient({ error: null }, fd)).rejects.toThrow("NEXT_REDIRECT:");
    expect(getDemoStore().cases.at(-1)).toMatchObject({ specialty: "pedodontics", treatment: "space_maintainer", teeth: [36, 75] });
  });
  it("rejects a minor without a guardian, naming both fields", async () => {
    const before = getDemoStore().patients.length;
    const { result } = await register({ name: "Minor Test", dateOfBirth: iso(-365 * 10), applianceType: "metal_braces" });
    expect(result?.error).toBeTruthy();
    expect(Object.keys(result?.fieldErrors ?? {})).toEqual(expect.arrayContaining(["guardianName", "guardianPhone"]));
    expect(getDemoStore().patients.length).toBe(before);
  });

  it("registers an adult with one open case in the chosen phase", async () => {
    const { id } = await register({
      name: "Adult Test", dateOfBirth: "1990-04-02", phone: "9000011111", applianceType: "ceramic_braces", phase: "records",
    });
    expect(id).toBeTruthy();
    const cases = getDemoStore().cases.filter((c) => c.patientId === id);
    expect(cases).toHaveLength(1);
    expect(cases[0]).toMatchObject({ phase: "records", applianceType: "ceramic_braces", recallWeeks: 6 });
  });

  it("generates progress_records for a case that starts active", async () => {
    const { id } = await register({
      name: "Active Test", dateOfBirth: "1992-01-15", phone: "9000022222", applianceType: "clear_aligners",
      phase: "active", startDate: iso(-30), alignerTotalTrays: "24",
    });
    const store = getDemoStore();
    const c = store.cases.find((x) => x.patientId === id)!;
    expect(c).toMatchObject({ phase: "active", recallWeeks: 8, alignerTotalTrays: 24 });
    expect(store.careEvents.some((e) => e.caseId === c.id && e.name === "Progress records")).toBe(true);
  });

  it("requires a start date for an active case", async () => {
    const { result } = await register({ name: "No Start", dateOfBirth: "1992-01-15", applianceType: "metal_braces", phase: "active" });
    expect(result?.fieldErrors?.startDate).toBeTruthy();
  });
});
