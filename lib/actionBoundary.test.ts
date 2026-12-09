import { describe, expect, it, vi } from "vitest";
import { classifyError } from "./offlineQueue";
import { messages } from "./i18n/messages";
import { genericError, patientFieldErrors } from "./actionBoundary";

describe("patientFieldErrors", () => {
  it("accepts the allowed sexes and ordinary text", () => {
    expect(patientFieldErrors({ name: "A", sex: "female", phone: "9876543210" })).toEqual({});
    expect(patientFieldErrors({ sex: null })).toEqual({});
  });
  it("rejects an unknown sex and over-long text", () => {
    expect(patientFieldErrors({ sex: "x" })).toEqual({ sex: "patients.error.sex" });
    expect(patientFieldErrors({ name: "n".repeat(121) })).toEqual({ name: "patients.error.textLong" });
  });
});

describe("generic error copy", () => {
  it.each(["en", "hi", "mr"] as const)("is not retried by the offline queue in %s", (locale) => {
    for (const key of ["common.error.generic", "settings.error.saveFailed", "patients.error.createFailed"]) {
      expect(classifyError(messages[locale][key])).toBe("permanent");
    }
  });
});

describe("genericError and the offline queue", () => {
  const t = (key: string) => messages.en[key];
  const quiet = () => vi.spyOn(console, "error").mockImplementation(() => {});
  it("returns a transient message for network-type failures in every language", () => {
    const spy = quiet();
    for (const locale of ["en", "hi", "mr"] as const) {
      const tl = (key: string) => messages[locale][key];
      expect(classifyError(genericError("x", { message: "TypeError: fetch failed" }, tl as never))).toBe("transient");
      expect(classifyError(genericError("x", { message: "503 Service Unavailable" }, tl as never))).toBe("transient");
    }
    spy.mockRestore();
  });
  it("keeps permanent database errors permanent", () => {
    const spy = quiet();
    expect(classifyError(genericError("x", { message: 'duplicate key value violates unique constraint "x"' }, t as never))).toBe("permanent");
    spy.mockRestore();
  });
});

describe("patientFieldErrors phone check", () => {
  it("rejects a phone that is not a 10-digit Indian number and accepts formatted ones", () => {
    expect(patientFieldErrors({ guardianPhone: "12345" }).guardianPhone).toBe("patients.error.phoneInvalid");
    expect(patientFieldErrors({ phone: "+91 90000 12345", guardianPhone: "9000012345" })).toEqual({});
    expect(patientFieldErrors({ phone: "" })).toEqual({});
  });
});
