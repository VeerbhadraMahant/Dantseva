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
vi.mock("@/lib/i18n/server", () => ({ getT: async () => ({ t: (key: string) => key, locale: "en" }) }));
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
      patient, cases: [],
    });
    const html = await renderReport();
    expect(html).toContain("Synthetic empty chart");
    expect(html).toContain("reports.case.noCase");
    expect(html).toContain("reports.case.noVisits");
  });

  it("groups history, dates and specialty details by case and links back to the selected case", async () => {
    const ortho = {
      record: { id: "braces", phase: "active", appliance_type: "metal_braces", problems: [], recall_weeks: 4 },
      visits: [{ id: "v1", visit_type: "adjustment", visit_date: "2026-11-05", notes: "Wire changed" }],
      careEvents: [],
      followUp: { risk: "on_track", nextVisitDate: "2026-12-03" },
    };
    const endo = {
      record: { id: "endo", specialty: "endodontics", treatment: "root_canal", teeth: [36], phase: "active", recall_weeks: 2 },
      visits: [{ id: "v2", visit_type: "procedure", visit_date: "2026-11-06", notes: "Canal details" }],
      careEvents: [],
      followUp: { risk: "at_risk", nextVisitDate: "2026-11-20" },
    };
    load.loadCaseData.mockResolvedValue({ patient, cases: [ortho, endo] });
    const html = renderToStaticMarkup(await PatientReportPage({
      params: Promise.resolve({ id: patient.id }), searchParams: Promise.resolve({ case: "endo" }),
    }));
    expect(html).toContain(`/patients/${patient.id}?case=endo`);
    const [first, second] = html.split("dental.specialties.endodontics");
    expect(first).toContain("dental.specialties.orthodontics");
    expect(first).toContain("Wire changed");
    expect(first).toContain("03 Dec 2026");
    expect(first).toContain("reports.case.thWires");
    expect(second).toContain("dental.treatments.root_canal · 36");
    expect(second).toContain("Canal details");
    expect(second).toContain("20 Nov 2026");
    expect(second).not.toContain("reports.case.thWires");
    expect(second).not.toContain("reports.case.schedule");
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
