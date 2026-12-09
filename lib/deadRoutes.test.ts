import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// Retired features: voice, consultation, postnatal, nutrition, ASHA, delivery closure.
const RETIRED = [
  "/listen", "/consult", "/api/voice-vitals", "/api/consultations",
  "/postnatal-summary", "postnatal-actions", "nutrition-actions", "asha-actions", "record_delivery",
];

describe("retired routes", () => {
  it.each(RETIRED)("nothing links to or calls %s", (route) => {
    // No shell: quoting differs between cmd and sh. git grep exits 1 on no match.
    const r = spawnSync(
      "git",
      [
        "grep", "--untracked", "-l", "-F", route,
        "--", "app", "components", "lib", "scripts", "next.config.ts",
        ":!lib/deadRoutes.test.ts",
      ],
      { encoding: "utf8" },
    );
    expect(r.status).toBeLessThanOrEqual(1);
    expect(r.stdout.trim()).toBe("");
  });
});
