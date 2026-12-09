// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const save = vi.fn();
vi.mock("@/components/offlineActions", () => ({ saveVisitAction: () => save }));
vi.mock("@/lib/i18n/provider", () => ({ useT: () => (key: string) => key, useLocale: () => "en" }));

import { VisitForm } from "@/components/VisitForm";

const props = { patientId: "p1", caseId: "c1", phase: "active" as const, appliance: "metal_braces", recallWeeks: 6 };

afterEach(() => {
  cleanup();
  save.mockReset();
});

describe("VisitForm", () => {
  it("clears the form after a successful save so Save cannot create a duplicate", async () => {
    save.mockResolvedValue({ error: null });
    render(createElement(VisitForm, props));
    const notes = screen.getByLabelText("visits.form.notes") as HTMLTextAreaElement;
    fireEvent.change(notes, { target: { value: "Changed wire" } });

    fireEvent.submit(notes.form!);
    await waitFor(() => expect(notes.value).toBe(""));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("keeps what was typed when the save returns an error", async () => {
    save.mockResolvedValue({ error: "nope" });
    render(createElement(VisitForm, props));
    const notes = screen.getByLabelText("visits.form.notes") as HTMLTextAreaElement;
    fireEvent.change(notes, { target: { value: "Changed wire" } });

    fireEvent.submit(notes.form!);
    await screen.findByText("nope");
    expect(notes.value).toBe("Changed wire");
  });
});
