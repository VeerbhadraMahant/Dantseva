// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { CaseRecord } from "@/app/(app)/patients/[id]/data";
import { NewPatientForm } from "@/components/NewPatientForm";
import { CaseEditor } from "./CaseEditor";

const actions = vi.hoisted(() => ({ push: vi.fn(), openCase: vi.fn(), saveCase: vi.fn(), createPatient: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: actions.push }) }));
vi.mock("@/app/(app)/patients/[id]/actions", () => actions);
vi.mock("@/app/(app)/patients/actions", () => actions);
vi.mock("@/lib/i18n/provider", () => ({ useT: () => (key: string, args?: { number: number }) => args ? key + args.number : key }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const options = ["metal_braces", "clear_aligners"];
const field = (name: string) => screen.getByLabelText(name) as HTMLSelectElement;

describe("specialty selection", () => {
  it("starts registration with an enabled treatment and keeps shared notes and mixed dentition", () => {
    render(<NewPatientForm applianceOptions={options} disabledTreatments={["orthodontic_care", "checkup"]} />);
    expect(field("dental.specialty").value).toBe("general");
    expect(field("dental.treatment").value).toBe("filling");
    expect(screen.queryByLabelText("patients.new.appliance")).toBeNull();
    fireEvent.click(field("dental.tooth36"));
    fireEvent.click(screen.getByText("dental.primary"));
    fireEvent.click(field("dental.tooth55"));
    fireEvent.change(field("patientDetail.editor.planNotes"), { target: { value: "Test plan" } });
    const form = new FormData(field("dental.specialty").form!);
    expect(form.getAll("teeth")).toEqual(["36", "55"]);
    expect(form.get("planNotes")).toBe("Test plan");
    expect(form.has("applianceType")).toBe(false);
  });

  it("drops retention and orthodontic fields before opening and navigating to the new case", async () => {
    actions.openCase.mockResolvedValue({ caseId: "new", error: null });
    render(<CaseEditor mode="open" patientId="patient" applianceOptions={options} />);
    fireEvent.click(screen.getByText("patientDetail.editor.openTitle"));
    const phase = await screen.findByLabelText("patientDetail.editor.phase") as HTMLSelectElement;
    fireEvent.change(phase, { target: { value: "retention" } });
    expect(field("patientDetail.editor.debondDate").value).toBeTruthy();
    fireEvent.change(field("dental.specialty"), { target: { value: "endodontics" } });
    expect(phase.value).toBe("active");
    expect(screen.queryByText("patientDetail.phase.retention")).toBeNull();
    fireEvent.submit(phase.form!);
    await waitFor(() => expect(actions.push).toHaveBeenCalledWith("/patients/patient?case=new"));
    const data = actions.openCase.mock.calls[0][1] as FormData;
    expect(data.get("treatment")).toBe("root_canal");
    for (const key of ["applianceType", "debondDate", "retainerUpper", "angleClass", "extractions"]) {
      expect(data.has(key)).toBe(false);
    }
  });

  it("keeps a disabled treatment available to finish an existing case", async () => {
    const value = {
      id: "case", specialty: "endodontics", treatment: "root_canal", teeth: [36],
      phase: "active", recall_weeks: 2, appliance_type: "none",
    } as CaseRecord;
    render(<CaseEditor mode="edit" patientId="patient" applianceOptions={options} value={value} disabledTreatments={["root_canal"]} />);
    fireEvent.click(screen.getByText("patientDetail.editor.title"));
    await screen.findByLabelText("dental.specialty");
    expect(field("dental.specialty").disabled).toBe(true);
    expect(field("dental.treatment").disabled).toBe(true);
    fireEvent.change(field("patientDetail.editor.phase"), { target: { value: "completed" } });
    const form = new FormData(field("dental.specialty").form!);
    expect(form.get("treatment")).toBe("root_canal");
    expect(form.getAll("teeth")).toEqual(["36"]);
    expect(form.get("closedDate")).toBeTruthy();
    expect(form.has("retainerUpper")).toBe(false);
  });
});
