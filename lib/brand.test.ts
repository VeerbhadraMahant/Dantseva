import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("brand", () => {
  it("no tracked source, config or asset names the old product", () => {
    // No shell: quoting differs between cmd and sh. git grep exits 1 on no match.
    const r = spawnSync(
      "git",
      [
        "grep", "--untracked", "-l", "-i", "matru",
        "--", ".", ":!docs", ":!*.md", ":!lib/brand.test.ts",
      ],
      { encoding: "utf8" },
    );
    expect(r.status).toBeLessThanOrEqual(1);
    expect(r.stdout.trim()).toBe("");
  });
});
