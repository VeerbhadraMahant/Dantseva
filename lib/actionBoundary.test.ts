import { describe, expect, it } from "vitest";
import { classifyError } from "./offlineQueue";
import { messages } from "./i18n/messages";
import { patientFieldErrors } from "./actionBoundary";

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
