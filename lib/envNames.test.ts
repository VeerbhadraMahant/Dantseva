import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("Supabase env names", () => {
  it("no tracked file reads the retired key names", () => {
    // No shell: quoting differs between cmd and sh. git grep exits 1 on no match.
    const r = spawnSync(
      "git",
      [
        "grep", "--untracked", "-l", "-E",
        "SUPABASE_ANON_KEY|SUPABASE_SERVICE_ROLE_KEY",
        "--", ".", ":!docs/superpowers", ":!lib/envNames.test.ts",
      ],
      { encoding: "utf8" },
    );
    expect(r.status).toBeLessThanOrEqual(1);
    expect(r.stdout.trim()).toBe("");
  });
});
