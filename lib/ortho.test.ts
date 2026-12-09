import { describe, expect, it } from "vitest";
import {
  alignersRunningOut,
  contactPhone,
  defaultRecallWeeks,
  estimatedTray,
  isMinor,
  isOpenPhase,
  nextVisitRequired,
  phaseAfterVisit,
  validatePatientInput,
  waitingToStart,
  type PatientInput,
} from "./ortho";

const today = new Date(2026, 11, 9);

describe("contactPhone", () => {
  const p = { phone: "9000000001", guardianPhone: "9000000002" };
  it("uses the guardian for a minor", () => {
    expect(contactPhone({ ...p, dateOfBirth: "2012-05-01" }, today)).toBe("9000000002");
  });
  it("uses the own phone for an adult", () => {
    expect(contactPhone({ ...p, dateOfBirth: "2000-01-01" }, today)).toBe("9000000001");
  });
  it("falls back to the guardian when an adult has no phone", () => {
    expect(contactPhone({ ...p, phone: null, dateOfBirth: "2000-01-01" }, today)).toBe("9000000002");
  });
  it("uses the own phone without a date of birth", () => {
    expect(contactPhone({ ...p, dateOfBirth: null }, today)).toBe("9000000001");
  });
  it("treats the 18th birthday as adult", () => {
    expect(isMinor("2008-12-09", today)).toBe(false);
    expect(isMinor("2008-12-10", today)).toBe(true);
    expect(contactPhone({ ...p, dateOfBirth: "2008-12-09" }, today)).toBe("9000000001");
  });
});

describe("validatePatientInput", () => {
  const ok: PatientInput = {
    name: "Asha", dateOfBirth: "2015-01-01", sex: "female", phone: "", guardianName: "Meera",
    guardianRelation: "mother", guardianPhone: "9000000002", referredBy: "", clinicPatientNo: "",
  };
  it("requires guardian name and phone for a minor", () => {
    const errs = validatePatientInput({ ...ok, guardianName: "", guardianPhone: "" }, today);
    expect(errs.guardianName).toBeTruthy();
    expect(errs.guardianPhone).toBeTruthy();
  });
  it("accepts a minor with a guardian", () => {
    expect(validatePatientInput(ok, today)).toEqual({});
  });
  it("requires a name", () => {
    expect(validatePatientInput({ ...ok, name: " " }, today).name).toBeTruthy();
  });
  it("rejects a future or invalid date of birth", () => {
    expect(validatePatientInput({ ...ok, dateOfBirth: "2027-01-01" }, today).dateOfBirth).toBeTruthy();
    expect(validatePatientInput({ ...ok, dateOfBirth: "nope" }, today).dateOfBirth).toBeTruthy();
    expect(validatePatientInput({ ...ok, dateOfBirth: "2026-02-31" }, today).dateOfBirth).toBe("patients.error.dobInvalid");
  });
});

describe("phases", () => {
  it("knows open phases", () => {
    expect(isOpenPhase("active")).toBe(true);
    expect(isOpenPhase("completed")).toBe(false);
    expect(isOpenPhase("discontinued")).toBe(false);
  });
  it("moves phase from a visit", () => {
    expect(phaseAfterVisit("awaiting_start", "start")).toBe("active");
    expect(phaseAfterVisit("active", "debond")).toBe("retention");
    expect(phaseAfterVisit("active", "adjustment")).toBe("active");
    expect(phaseAfterVisit("consultation", "records")).toBe("records");
  });
  it("requires a next visit only for treatment phases", () => {
    expect(nextVisitRequired("retention")).toBe(false);
    expect(nextVisitRequired("active")).toBe(true);
  });
});

describe("defaultRecallWeeks", () => {
  it("is 8 for aligners and 6 otherwise", () => {
    expect(defaultRecallWeeks("clear_aligners")).toBe(8);
    expect(defaultRecallWeeks("metal_braces")).toBe(6);
    expect(defaultRecallWeeks("my custom appliance")).toBe(6);
  });
});

describe("aligners", () => {
  it("estimates the tray", () => {
    expect(estimatedTray({ trayReached: 14, visitDate: "2026-11-25", trayChangeDays: 14 }, today)).toBe(15);
  });
  const base = { trayReached: 20, trayChangeDays: 14, lastVisitDate: "2026-12-01", traysInHand: 22, nextVisitDate: "2027-01-26" };
  it("flags running out before the next visit", () => {
    expect(alignersRunningOut(base)).toBe(true);
    expect(alignersRunningOut({ ...base, nextVisitDate: "2026-12-20" })).toBe(false);
    expect(alignersRunningOut({ ...base, trayReached: null })).toBe(false);
  });
});

describe("waitingToStart", () => {
  const c = { phase: "records" as const, startDate: null, consultationDate: "2026-10-01", createdAt: "2026-10-02T00:00:00Z" };
  it("flags old cases that have not started", () => {
    expect(waitingToStart(c, today, 30)).toBe(true);
    expect(waitingToStart({ ...c, phase: "active" }, today, 30)).toBe(false);
  });
});
