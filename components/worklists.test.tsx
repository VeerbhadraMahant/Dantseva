// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ClinicSnapshot, PatientRow } from "@/lib/snapshot";
import { makeTranslator } from "@/lib/i18n/translate";
import { buildToday } from "@/app/(app)/today/view-model";
import { buildDirectory } from "@/app/(app)/patients/view-model";
import { PatientTable } from "@/components/PatientTable";
import { TodayWorklist } from "@/components/today/TodayWorklist";
import { CallQueue, type CallRow } from "@/components/CallQueue";
import { logBatchContacts } from "@/app/(app)/calls/actions";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/demo-data", () => ({ getDemoSnapshot: vi.fn() }));
vi.mock("@/lib/i18n/provider", () => ({ useT: () => makeTranslator("en") }));
vi.mock("@/app/(app)/calls/actions", () => ({ logBatchContacts: vi.fn() }));
vi.mock("@/components/offlineActions", () => ({ submitQuickContact: vi.fn(), submitContactLog: vi.fn() }));

afterEach(cleanup);

const baseCase = {
  phase: "active" as const, applianceType: "none", alignerTotalTrays: null, trayChangeDays: 14, recallWeeks: 2,
  consultationDate: null, startDate: "2026-10-01", debondDate: null, createdAt: "2026-10-01", teeth: [36],
};
const rootCanal: PatientRow = {
  id: "p", name: "Neha", status: "active", clinicPatientNo: null, dateOfBirth: null, sex: null,
  phone: null, guardianName: null, guardianPhone: null, contactPhone: null, latestVisit: null, noAnswerStreak: 0,
  lastContact: null, openEvents: [], nextVisitDate: "2026-11-04", risk: "lost",
  openCase: { ...baseCase, id: "rc", specialty: "endodontics", treatment: "root_canal" },
};
const crown: PatientRow = {
  ...rootCanal, nextVisitDate: "2026-12-09", risk: "on_track",
  openCase: { ...baseCase, id: "c", specialty: "prosthodontics", treatment: "crown" },
};
const snapshot: ClinicSnapshot = {
  clinic: { name: "Demo", riskAtRiskDays: 7, riskLostDays: 30, waitingStartDays: 30, wireOptions: [], applianceOptions: [] },
  rows: [rootCanal], caseRows: [rootCanal, crown], today: "2026-12-09",
};

it("lists one patient, links both treatments on the same tooth and filters risk by specialty", async () => {
  render(<PatientTable rows={buildDirectory(snapshot, "en")} initialFilter="all" />);
  expect(screen.getAllByRole("row")).toHaveLength(2); // header + one patient
  expect(screen.getByRole("link", { name: /Root canal treatment · 36/ }).getAttribute("href")).toBe("/patients/p?case=rc");
  expect(screen.getByRole("link", { name: /Crown · 36/ }).getAttribute("href")).toBe("/patients/p?case=c");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "crown" } });
  expect(await screen.findByText("Neha")).toBeTruthy();
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "endodontics" } });
  expect(await screen.findByText(/No patients match/)).toBeTruthy();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  expect(await screen.findByText("Neha")).toBeTruthy();
  expect(screen.getByRole("tab", { name: "Lost 1" })).toBeTruthy();
  expect(screen.getByRole("tab", { name: "Due 0" })).toBeTruthy();
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "prosthodontics" } });
  expect(screen.getByRole("link", { name: "Neha" }).getAttribute("href")).toBe("/patients/p?case=c");
});

it("keeps each Today appointment and its reminder linked to the correct treatment", () => {
  const sections = buildToday([rootCanal, crown], new Date(2026, 11, 9), snapshot.clinic);
  expect(sections.dueToday[0].caseId).toBe("c");
  expect(sections.overdue[0].caseId).toBe("rc");
  render(<TodayWorklist sections={sections} links={{
    rc: { tel: null, whatsapp: "/reminder/rc" }, c: { tel: null, whatsapp: "/reminder/c" },
  }} />);
  const hrefs = screen.getAllByRole("link").map((el) => el.getAttribute("href"));
  expect(hrefs).toEqual(["/patients/p?case=c", "/reminder/c", "/patients/p?case=rc", "/reminder/rc"]);
});

it("shows both cases in Calls and logs a batch contact just once per patient", async () => {
  const row: CallRow = {
    id: "p", caseId: "rc", name: "Neha", caseLine: "Root canal · 36", phone: null, risk: "lost", reason: "lost",
    overdueItems: [], overdueDays: 35, visitLateDays: 35, noVisitBooked: false, noAnswerStreak: 0, attempts30d: 0,
    contactedToday: false, lastContact: null, tel: null, whatsapp: null,
  };
  vi.mocked(logBatchContacts).mockResolvedValue({ error: null, loggedCount: 1, skippedCount: 0 });
  render(<CallQueue rows={[row, { ...row, caseId: "c", caseLine: "Crown · 36" }]} initialFilter="all" />);
  expect(screen.getAllByRole("link").map((el) => el.getAttribute("href"))).toEqual(["/patients/p?case=rc", "/patients/p?case=c"]);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all patients in this list" }));
  fireEvent.click(screen.getByRole("button", { name: "Log for 1 selected" }));
  fireEvent.click(screen.getByRole("button", { name: "Yes, Log Contacts" }));
  expect(await screen.findByText(/Logged 1 contact/)).toBeTruthy();
  expect(vi.mocked(logBatchContacts).mock.calls[0][0]).toEqual(["p"]);
});
