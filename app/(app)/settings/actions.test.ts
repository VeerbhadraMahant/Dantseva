import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { updateOptionList, updateRiskThresholds, updateScheduleItem } from "@/app/(app)/settings/actions";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));
vi.mock("@/lib/demo-data", () => ({ setDemoDoctorProfile: vi.fn() }));
vi.mock("@/lib/i18n/server", () => ({
  getT: async () => ({ t: (key: string, params?: Record<string, unknown>) => (params ? `${key}:${JSON.stringify(params)}` : key) }),
}));

const doctor = { userId: "d1", clinicId: "c1", clinicName: "Clinic", fullName: "Dr", role: "doctor" } as const;
const staff = { ...doctor, userId: "s1", role: "staff" } as const;
const ITEM_ID = "3f6c1b0e-8a55-4d0e-9a53-1c7d2d5b7f10";

const query = {
  update: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn(),
};
// Awaiting the chain (clinics update) resolves like a Supabase response.
Object.assign(query, { then: (resolve: (v: unknown) => void) => resolve({ error: null }) });
const from = vi.fn().mockReturnValue(query);

const form = (entries: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.set(k, v);
  return f;
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue(doctor);
  vi.mocked(createClient).mockResolvedValue({ from } as unknown as Awaited<ReturnType<typeof createClient>>);
  query.maybeSingle.mockResolvedValue({ data: { id: ITEM_ID }, error: null });
});

describe("updateOptionList", () => {
  it("trims, de-duplicates and drops empty values", async () => {
    await expect(updateOptionList("wires", [" 0.014 NiTi ", "0.014 NiTi", "", "  ", "19x25 SS"])).resolves.toEqual({ error: null });
    expect(from).toHaveBeenCalledWith("clinics");
    expect(query.update).toHaveBeenCalledWith({ wire_options: ["0.014 NiTi", "19x25 SS"] });
    expect(query.eq).toHaveBeenCalledWith("id", "c1");
  });

  it("writes appliances to appliance_options", async () => {
    await updateOptionList("appliances", ["metal_braces"]);
    expect(query.update).toHaveBeenCalledWith({ appliance_options: ["metal_braces"] });
  });

  it("rejects 41 values", async () => {
    const values = Array.from({ length: 41 }, (_, i) => `wire ${i}`);
    const result = await updateOptionList("wires", values);
    expect(result.error).toContain("settings.error.optionsTooMany");
    expect(query.update).not.toHaveBeenCalled();
  });

  it("accepts 40 values and rejects a value over 40 characters", async () => {
    await expect(updateOptionList("wires", Array.from({ length: 40 }, (_, i) => `w${i}`))).resolves.toEqual({ error: null });
    const result = await updateOptionList("wires", ["x".repeat(41)]);
    expect(result.error).toContain("settings.error.optionsTooLong");
  });

  it("rejects staff", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(staff);
    await expect(updateOptionList("wires", ["a"])).resolves.toEqual({ error: "settings.error.doctorOnly" });
    expect(query.update).not.toHaveBeenCalled();
  });
});

describe("updateScheduleItem", () => {
  const valid = { name: "Retainer check", anchor: "debond", offsetStartDays: "175", offsetEndDays: "196", isCritical: "on" };

  it("saves the item", async () => {
    await expect(updateScheduleItem(ITEM_ID, form(valid))).resolves.toEqual({ error: null });
    expect(query.update).toHaveBeenCalledWith({
      name: "Retainer check", anchor: "debond", offset_start_days: 175, offset_end_days: 196, is_critical: true,
    });
  });

  it("rejects an end before the start", async () => {
    await expect(updateScheduleItem(ITEM_ID, form({ ...valid, offsetEndDays: "100" }))).resolves.toEqual({ error: "settings.error.scheduleOrder" });
    expect(query.update).not.toHaveBeenCalled();
  });

  it("rejects an unknown anchor", async () => {
    await expect(updateScheduleItem(ITEM_ID, form({ ...valid, anchor: "other" }))).resolves.toEqual({ error: "settings.error.scheduleInvalid" });
  });
});

describe("updateRiskThresholds", () => {
  const valid = { riskAtRiskDays: "7", riskLostDays: "30", waitingStartDays: "30" };

  it("saves all three thresholds", async () => {
    await expect(updateRiskThresholds({ error: null }, form(valid))).resolves.toEqual({ error: null });
    expect(query.update).toHaveBeenCalledWith({ risk_at_risk_days: 7, risk_lost_days: 30, waiting_start_days: 30 });
  });

  it.each(["7", "5"])("rejects lost (%s days) at or below at risk", async (lost) => {
    await expect(updateRiskThresholds({ error: null }, form({ ...valid, riskLostDays: lost }))).resolves.toEqual({ error: "settings.error.thresholdOrder" });
    expect(query.update).not.toHaveBeenCalled();
  });

  it("rejects a missing waiting-start value", async () => {
    await expect(updateRiskThresholds({ error: null }, form({ riskAtRiskDays: "7", riskLostDays: "30" }))).resolves.toEqual({ error: "settings.error.thresholdNumber" });
  });
});
