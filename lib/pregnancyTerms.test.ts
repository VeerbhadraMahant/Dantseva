import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("pregnancy terms", () => {
  it("no tracked source, script or e2e file keeps pregnancy or obstetric wording", () => {
    // No shell: quoting differs between cmd and sh. git grep exits 1 on no match.
    const r = spawnSync(
      "git",
      [
        "grep", "--untracked", "-n", "-i", "-E",
        // Word edges are spelled out: no backslashes to escape. Bare "mother" stays allowed (a guardian relation).
        "(^|[^[:alnum:]_])(anc|lmp|edd|trimester|gestation|gravida|antenatal|postnatal|newborn|fogsi|rh_negative|anc_[a-z]*)([^[:alnum:]_]|$)|pregnan|mothers([^[:alnum:]_]|$)|mother's|obstetric|pmsma|गर्भ|प्रसव|प्रसूत|नवजात",
        "--", "app", "components", "lib", "scripts", "e2e", ":!lib/pregnancyTerms.test.ts", ":!lib/deadRoutes.test.ts",
      ],
      { encoding: "utf8" },
    );
    expect(r.status).toBeLessThanOrEqual(1);
    expect(r.stdout.trim()).toBe("");
  });
});
