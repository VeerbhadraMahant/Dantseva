import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  addDemoPatient,
  addDemoDocument,
  assignDemoDocument,
  deleteDemoDocument,
  getDemoDisabledTreatments,
  getDemoDocuments,
  getDemoPatientDetail,
  getDemoSnapshot,
  getDemoStore,
  logDemoContact,
  markDemoCareEventDone,
  openDemoCase,
  recordDemoVisit,
  resetDemoStore,
  saveDemoCase,
  setDemoDisabledTreatments,
  updateDemoPatient,
} from "./demo-data";
import { alignersRunningOut, waitingToStart, ageOn, type CasePhase } from "./ortho";
import { parseLocalDate, daysBetween } from "./format";
import { todayInClinicTimezone, toISODate } from "./today";

beforeAll(() => resetDemoStore());
afterAll(() => resetDemoStore());

const today = () => todayInClinicTimezone();
const iso = (offset: number) => {
  const t = today();
  return toISODate(new Date(t.getFullYear(), t.getMonth(), t.getDate() + offset));
};
const adult = { name: "Synthetic Adult", dateOfBirth: "1990-04-02", sex: "female", phone: "9000099001", guardianName: null, guardianRelation: null, guardianPhone: null, referredBy: null, clinicPatientNo: null };

describe("synthetic practice", () => {
  it("has about 40 patients, every phase and every follow-up state", () => {
    const { rows, clinic, today: todayIso } = getDemoSnapshot();
    expect(rows.length).toBeGreaterThanOrEqual(38);
    const t = parseLocalDate(todayIso);
    const phases = new Set<CasePhase>(getDemoStore().cases.map((c) => c.phase));
    for (const p of ["consultation", "records", "awaiting_start", "active", "retention", "completed", "discontinued"] as const) {
      expect(phases.has(p)).toBe(true);
    }
    expect(rows.some((r) => r.risk === "lost")).toBe(true);
    expect(rows.some((r) => r.risk === "at_risk")).toBe(true);
    expect(rows.some((r) => r.nextVisitDate === todayIso)).toBe(true);
    expect(rows.some((r) => r.openEvents.some((e) => /^Retainer check/.test(e.name) && (e.status === "due" || e.status === "overdue")))).toBe(true);
    expect(rows.some((r) => r.openCase && alignersRunningOut({
      trayReached: r.latestVisit?.alignerTray ?? null,
      trayChangeDays: r.openCase.trayChangeDays,
      lastVisitDate: r.latestVisit?.visitDate ?? null,
      traysInHand: r.latestVisit?.traysGivenThrough ?? r.openCase.alignerTotalTrays,
      nextVisitDate: r.nextVisitDate,
    }))).toBe(true);
    expect(rows.some((r) => r.openCase && waitingToStart(r.openCase, t, clinic.waitingStartDays))).toBe(true);
    expect(rows.some((r) => r.openCase === null)).toBe(true);
    // An active case with no booked visit is at risk.
    expect(rows.some((r) => r.openCase?.phase === "active" && r.nextVisitDate === null && r.risk === "at_risk")).toBe(true);
  });

  it("keeps siblings on one guardian phone as two people, and flags a minor turning 18", () => {
    const { patients } = getDemoStore();
    const byPhone = new Map<string, typeof patients>();
    for (const p of patients) if (p.guardianPhone) byPhone.set(p.guardianPhone, [...(byPhone.get(p.guardianPhone) ?? []), p]);
    const siblings = [...byPhone.values()].find((g) => g.length >= 2);
    expect(siblings).toBeDefined();
    expect(new Set(siblings!.map((p) => p.personId)).size).toBe(siblings!.length);

    const t = today();
    const soon = patients.filter((p) => {
      if (ageOn(p.dateOfBirth, t) !== 17) return false;
      const d = parseLocalDate(p.dateOfBirth!);
      const next = new Date(t.getFullYear(), d.getMonth(), d.getDate());
      if (next < t) next.setFullYear(t.getFullYear() + 1);
      return daysBetween(t, next) <= 30;
    });
    expect(soon.length).toBeGreaterThanOrEqual(1);
  });

  it("uses only synthetic 90000 phone numbers", () => {
    for (const p of getDemoStore().patients) {
      for (const phone of [p.phone, p.guardianPhone, p.altPhone]) if (phone) expect(phone.startsWith("90000")).toBe(true);
    }
  });
});

describe("store operations apply the database rules", () => {
  it("rejects a minor without a guardian and a missing name", () => {
    const minor = { ...adult, dateOfBirth: iso(-365 * 10) };
    expect(() => addDemoPatient(minor, { applianceType: "metal_braces" })).toThrow("guardian_required");
    expect(() => addDemoPatient({ ...adult, name: "  " }, { applianceType: "metal_braces" })).toThrow("name_required");
    expect(() => addDemoPatient({ ...adult, dateOfBirth: iso(5) }, { applianceType: "metal_braces" })).toThrow("dob_in_future");
  });

  it("creates a patient with one open case and the progress records event when started", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Started" }, { applianceType: "metal_braces", phase: "active", startDate: iso(-10) });
    const detail = getDemoPatientDetail(id)!;
    expect(detail.cases).toHaveLength(1);
    expect(detail.openCase?.phase).toBe("active");
    expect(detail.openCase?.recall_weeks).toBe(6);
    expect(detail.careEvents.map((e) => e.name)).toEqual(["Progress records"]);
    expect(getDemoPatientDetail("no-such-synthetic-patient")).toBeNull();
  });

  it("links the same person and separates siblings", () => {
    const a = addDemoPatient({ ...adult, name: "Synthetic Twin" }, { applianceType: "metal_braces" });
    const b = addDemoPatient({ ...adult, name: " synthetic twin " }, { applianceType: "metal_braces" });
    const guardian = { guardianName: "Synthetic Parent", guardianRelation: "Mother", guardianPhone: "9000099002", phone: null };
    const dob = iso(-365 * 9);
    const s1 = addDemoPatient({ ...adult, ...guardian, name: "Synthetic Kid One", dateOfBirth: dob }, { applianceType: "metal_braces" });
    const s2 = addDemoPatient({ ...adult, ...guardian, name: "Synthetic Kid Two", dateOfBirth: dob }, { applianceType: "metal_braces" });
    const person = (id: string) => getDemoPatientDetail(id)!.patient.person_id;
    expect(person(a)).toBe(person(b));
    expect(person(s1)).not.toBe(person(s2));
  });

  it("moves phase and dates from a visit and replays one visit once", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Start" }, { applianceType: "metal_braces", phase: "awaiting_start", consultationDate: iso(-5) });
    const caseId = getDemoPatientDetail(id)!.openCase!.id;
    const visit = { visitDate: iso(0), visitType: "start" as const, nextVisitDate: iso(42) };
    const first = recordDemoVisit(caseId, visit, "11111111-1111-4111-8111-111111111111");
    const again = recordDemoVisit(caseId, visit, "11111111-1111-4111-8111-111111111111");
    expect(again).toBe(first);
    const detail = getDemoPatientDetail(id)!;
    expect(detail.visits).toHaveLength(1);
    expect(detail.openCase).toMatchObject({ phase: "active", start_date: iso(0) });
    expect(detail.careEvents.map((e) => e.name)).toEqual(["Progress records"]);
  });

  it("requires a next visit while the case is awaiting, records or active", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Adjust" }, { applianceType: "metal_braces", phase: "active", startDate: iso(-30) });
    const caseId = getDemoPatientDetail(id)!.openCase!.id;
    expect(() => recordDemoVisit(caseId, { visitType: "adjustment" })).toThrow("next_visit_required");
    expect(() => recordDemoVisit("no-such-case", { visitType: "adjustment", nextVisitDate: iso(7) })).toThrow("case_not_found");
  });

  it("debond creates the retention events and needs no next visit", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Debond" }, { applianceType: "metal_braces", phase: "active", startDate: iso(-400) });
    const caseId = getDemoPatientDetail(id)!.openCase!.id;
    recordDemoVisit(caseId, { visitType: "debond", visitDate: iso(0) });
    const detail = getDemoPatientDetail(id)!;
    expect(detail.openCase).toMatchObject({ phase: "retention", debond_date: iso(0) });
    expect(detail.careEvents.filter((e) => e.name.startsWith("Retainer check"))).toHaveLength(5);
    expect(detail.risk.risk).toBe("on_track");
  });

  it("moving to retention needs a debond date and then creates the retention events", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Retain" }, { applianceType: "metal_braces", phase: "active", startDate: iso(-400) });
    const c = getDemoPatientDetail(id)!.openCase!;
    expect(() => saveDemoCase(c.id, { phase: "retention" }, c.updated_at)).toThrow("debond_required");
    saveDemoCase(c.id, { phase: "retention", debondDate: iso(-30) }, c.updated_at);
    expect(getDemoPatientDetail(id)!.careEvents.filter((e) => e.name.startsWith("Retainer check"))).toHaveLength(5);
  });

  it("a retainer check visit completes the earliest open retention event", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Retainer Visit" }, { applianceType: "metal_braces", phase: "retention", debondDate: iso(-90) });
    const caseId = getDemoPatientDetail(id)!.openCase!.id;
    recordDemoVisit(caseId, { visitType: "retainer_check", visitDate: iso(0) });
    const done = getDemoStore().careEvents.filter((e) => e.caseId === caseId && e.completedAt).map((e) => e.templateItemId);
    expect(done).toEqual(["retention_3m"]);
  });

  it("supports concurrent treatments of the same specialty", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Second" }, { applianceType: "metal_braces" });
    const first = getDemoPatientDetail(id)!.openCase!;
    const second = openDemoCase(id, { applianceType: "clear_aligners" });
    expect(getDemoSnapshot().caseRows?.filter((row) => row.id === id)).toHaveLength(2);
    saveDemoCase(first.id, { phase: "completed" }, first.updated_at);
    const detail = getDemoPatientDetail(id)!;
    expect(detail.cases).toHaveLength(2);
    expect(detail.openCase?.id).toBe(second);
    expect(detail.openCase?.recall_weeks).toBe(8);
  });

  it("keeps appointments, events and risk independent for the same patient and tooth", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Shared" }, {
      applianceType: "metal_braces", phase: "retention", debondDate: iso(-30), teeth: [11],
    });
    const ortho = getDemoPatientDetail(id)!.openCase!;
    expect(ortho).toMatchObject({ specialty: "orthodontics", treatment: "orthodontic_care", teeth: [11] });
    const filling = openDemoCase(id, {
      applianceType: "none", specialty: "general", treatment: "filling", teeth: [11, 51, 85], phase: "active", startDate: iso(-40),
    });
    recordDemoVisit(filling, { visitType: "procedure", visitDate: iso(-35), nextVisitDate: iso(-31) }, "offline-key");
    expect(() => recordDemoVisit(ortho.id, { visitType: "adjustment" }, "offline-key")).toThrow("visit_case_mismatch");
    recordDemoVisit(ortho.id, { visitType: "adjustment", nextVisitDate: iso(5) });
    const { rows, caseRows } = getDemoSnapshot();
    expect(rows.filter((r) => r.id === id)).toHaveLength(1);
    expect(rows.find((r) => r.id === id)).toMatchObject({ openCase: { id: filling }, risk: "lost", nextVisitDate: iso(-31) });
    expect(caseRows?.find((r) => r.openCase?.id === filling)).toMatchObject({
      openCase: { teeth: [11, 51, 85], applianceType: "none" }, openEvents: [], latestVisit: { caseId: filling },
    });
    expect(caseRows?.find((r) => r.openCase?.id === ortho.id)).toMatchObject({
      nextVisitDate: iso(5), latestVisit: { caseId: ortho.id }, risk: "on_track", openEvents: [expect.objectContaining({ status: "due" })],
    });
    expect(getDemoPatientDetail(id)!.risk.case_id).toBe(filling);
    recordDemoVisit(filling, { visitType: "review", nextVisitDate: iso(7) });
    expect(getDemoPatientDetail(id)!.risk.case_id).toBe(ortho.id);
  });

  it("validates specialty, primary and permanent teeth, and keeps disabled treatments editable", () => {
    const input = { specialty: "general", treatment: "filling", applianceType: "none", teeth: [18, 48, 55, 85] };
    const id = addDemoPatient({ ...adult, name: "Synthetic Teeth" }, input);
    const c = getDemoPatientDetail(id)!.openCase!;
    for (const teeth of [[19], [56], [91], [11, 11]]) {
      expect(() => saveDemoCase(c.id, { teeth }, c.updated_at)).toThrow("invalid_teeth");
    }
    expect(() => openDemoCase(id, { ...input, specialty: "endodontics" })).toThrow("invalid_treatment");
    expect(() => recordDemoVisit(c.id, { visitType: "debond" })).toThrow("invalid_visit_type");
    expect(() => saveDemoCase(c.id, { treatment: "cleaning" }, c.updated_at)).toThrow("treatment_immutable");
    setDemoDisabledTreatments(["filling"]);
    try {
      expect(getDemoDisabledTreatments()).toEqual(["filling"]);
      expect(() => openDemoCase(id, input)).toThrow("treatment_disabled");
      saveDemoCase(c.id, { teeth: [12] }, c.updated_at);
      expect(getDemoPatientDetail(id)!.openCase?.teeth).toEqual([12]);
      recordDemoVisit(c.id, { visitType: "start", nextVisitDate: iso(7) });
      expect(getDemoPatientDetail(id)!.careEvents).toEqual([]);
    } finally {
      setDemoDisabledTreatments([]);
    }
  });

  it("closes a case: closed date, events skipped, optimistic lock", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Close" }, { applianceType: "metal_braces", phase: "active", startDate: iso(-20) });
    const c = getDemoPatientDetail(id)!.openCase!;
    expect(() => saveDemoCase(c.id, { phase: "discontinued" }, c.updated_at)).toThrow("discontinued_reason_required");
    expect(() => saveDemoCase(c.id, { phase: "completed" }, "2000-01-01T00:00:00.000Z")).toThrow("stale_case");
    expect(() => saveDemoCase(c.id, { phase: "completed" }, null as unknown as string)).toThrow("stale_case");
    saveDemoCase(c.id, { phase: "discontinued", discontinuedReason: "Moved" }, c.updated_at);
    const detail = getDemoPatientDetail(id)!;
    expect(detail.openCase).toBeNull();
    expect(detail.cases[0]).toMatchObject({ phase: "discontinued", closed_date: iso(0) });
    expect(detail.careEvents[0]).toMatchObject({ status: "skipped", skipped_reason: "case_closed" });
  });

  it("rejects visits on a closed case and allows reopening beside an open case", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Reopen" }, { applianceType: "metal_braces", phase: "active", startDate: iso(-20) });
    const first = getDemoPatientDetail(id)!.openCase!;
    saveDemoCase(first.id, { phase: "completed" }, first.updated_at);
    expect(() => recordDemoVisit(first.id, { visitType: "adjustment", nextVisitDate: iso(7) })).toThrow("case_closed");
    openDemoCase(id, { applianceType: "clear_aligners" });
    const closed = getDemoPatientDetail(id)!.cases.find((c) => c.id === first.id)!;
    saveDemoCase(first.id, { phase: "active" }, closed.updated_at);
    expect(getDemoSnapshot().caseRows?.filter((r) => r.id === id)).toHaveLength(2);
  });

  it("keeps the start date when a second start visit is recorded", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Twice" }, { applianceType: "metal_braces", phase: "awaiting_start" });
    const caseId = getDemoPatientDetail(id)!.openCase!.id;
    recordDemoVisit(caseId, { visitType: "start", visitDate: iso(-3), nextVisitDate: iso(30) });
    recordDemoVisit(caseId, { visitType: "start", visitDate: iso(0), nextVisitDate: iso(30) });
    expect(getDemoPatientDetail(id)!.openCase?.start_date).toBe(iso(-3));
  });

  it("applies the table constraints", () => {
    expect(() => addDemoPatient({ ...adult, name: "Synthetic Recall" }, { applianceType: "metal_braces", recallWeeks: 27 })).toThrow();
    expect(() => addDemoPatient({ ...adult, name: "Synthetic Tray" }, { applianceType: "clear_aligners", trayChangeDays: 61 })).toThrow();
    expect(() => addDemoPatient({ ...adult, name: "Synthetic Total" }, { applianceType: "clear_aligners", alignerTotalTrays: 0 })).toThrow();
    addDemoPatient({ ...adult, name: "Synthetic Number A", clinicPatientNo: "ZZ-1" }, { applianceType: "metal_braces" });
    expect(() => addDemoPatient({ ...adult, name: "Synthetic Number B", clinicPatientNo: "zz-1" }, { applianceType: "metal_braces" }))
      .toThrowError(expect.objectContaining({ code: "23505" }));
  });

  it("updates a patient with the guardian rule and the optimistic lock", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Edit" }, { applianceType: "metal_braces" });
    const p = getDemoPatientDetail(id)!.patient;
    expect(() => updateDemoPatient(id, { dateOfBirth: iso(-365 * 8) }, p.updated_at)).toThrow("guardian_required");
    expect(() => updateDemoPatient(id, { phone: "9000099003" }, undefined as unknown as string)).toThrow("stale_patient");
    expect(() => updateDemoPatient(id, { phone: "9000099003" }, "2000-01-01T00:00:00.000Z")).toThrow("stale_patient");
    updateDemoPatient(id, { phone: "9000099003" }, p.updated_at);
    expect(getDemoPatientDetail(id)!.patient.phone).toBe("9000099003");
    expect(() => updateDemoPatient("no-such", { phone: "1" }, "2000-01-01T00:00:00.000Z")).toThrow("patient_not_found");
  });

  it("marks a care event done and undoes it", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Records" }, { applianceType: "metal_braces", phase: "active", startDate: iso(-320) });
    const event = getDemoPatientDetail(id)!.careEvents[0];
    expect(event.status).toBe("due");
    markDemoCareEventDone(event.id, iso(0));
    expect(getDemoPatientDetail(id)!.careEvents[0].status).toBe("done");
    markDemoCareEventDone(event.id, null);
    expect(getDemoPatientDetail(id)!.careEvents[0].status).toBe("due");
  });

  it("logs contacts", () => {
    const id = addDemoPatient({ ...adult, name: "Synthetic Contact" }, { applianceType: "metal_braces" });
    logDemoContact(id, "whatsapp", "reached", "Confirmed appointment");
    expect(getDemoPatientDetail(id)!.contacts[0].outcome).toBe("reached");
  });
});

describe("documents", () => {
  it("adds, searches, assigns and deletes demo documents", () => {
    const patientId = getDemoStore().patients[0].id;
    const doc = addDemoDocument({ docType: "scan", source: "camera", ocrText: "Test panoramic radiograph report", ocrStatus: "done" });
    expect(getDemoDocuments(undefined, "panoramic").some((d) => d.id === doc.id)).toBe(true);
    expect(assignDemoDocument(doc.id, patientId, "scan", "2026-09-22")).toBe(true);
    const updated = getDemoDocuments().find((d) => d.id === doc.id);
    expect(updated?.patient_id).toBe(patientId);
    expect(updated?.patients?.name).toBe(getDemoStore().patients[0].name);
    expect(deleteDemoDocument(doc.id)).toEqual({ patientId, docType: "scan" });
    expect(deleteDemoDocument("missing-doc-id")).toBeNull();
  });
});
