import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PatientReportPage from "./page";

const load = vi.hoisted(() => ({ loadCaseData: vi.fn() }));
vi.mock("../data", () => load);
vi.mock("next/headers", () => ({ cookies: async () => ({}) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); } }));
vi.mock("@/lib/auth", () => ({
  isDemoActive: () => false,
  getCurrentUser: async () => ({ clinicName: "Synthetic clinic", role: "doctor" }),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));
vi.mock("@/lib/i18n/provider", () => ({ useT: () => (key: string) => key, useLocale: () => "en" }));

const patient = {
  id: "synthetic-report-record",
  name: "Synthetic empty chart",
  clinic_patient_no: null,
  date_of_birth: null,
  phone: null,
  guardian_name: null,
  guardian_phone: null,
};

async function renderReport() {
  return renderToStaticMarkup(await PatientReportPage({ params: Promise.resolve({ id: patient.id }) }));
}

describe("case summary report page", () => {
  beforeEach(() => load.loadCaseData.mockReset());

  it("prints a patient with no case without clinical findings", async () => {
    load.loadCaseData.mockResolvedValue({
      patient, cases: [], openCase: null, careEvents: [], visits: [], risk: { risk: "on_track", next_visit_date: null },
    });
    const html = await renderReport();
    expect(html).toContain("Synthetic empty chart");
    expect(html).toContain("reports.case.noCase");
    expect(html).toContain("reports.case.noVisits");
  });

  it("blocks the report when a read fails", async () => {
    load.loadCaseData.mockResolvedValue("unavailable");
    // The page throws, so the app error boundary renders the retry state and no figure is printed.
    await expect(renderReport()).rejects.toThrow("Unable to load clinical data");
  });

  it("returns the normal missing-record outcome for an unknown patient", async () => {
    load.loadCaseData.mockResolvedValue(null);
    await expect(renderReport()).rejects.toThrow("not found");
  });
});
