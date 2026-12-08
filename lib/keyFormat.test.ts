import { describe, expect, it } from "vitest";
import { keyFormatError } from "../scripts/keyFormat.mjs";

const jwt = (role: string) =>
  `h.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.s`;

describe("keyFormatError", () => {
  it("accepts matching keys", () => {
    expect(keyFormatError("publishable", "sb_publishable_abc")).toBeNull();
    expect(keyFormatError("publishable", jwt("anon"))).toBeNull();
    expect(keyFormatError("secret", "sb_secret_abc")).toBeNull();
    expect(keyFormatError("secret", jwt("service_role"))).toBeNull();
  });
  it("rejects a secret key in the public var", () => {
    expect(keyFormatError("publishable", "sb_secret_abc")).toMatch(/secret key/);
    expect(keyFormatError("publishable", jwt("service_role"))).toMatch(/service_role/);
  });
  it("rejects a publishable key in the secret var", () => {
    expect(keyFormatError("secret", "sb_publishable_abc")).toMatch(/publishable key/);
    expect(keyFormatError("secret", jwt("anon"))).toMatch(/anon/);
  });
  it("rejects unknown formats", () => {
    expect(keyFormatError("publishable", "placeholder")).toMatch(/sb_publishable_/);
    expect(keyFormatError("secret", "placeholder")).toMatch(/sb_secret_/);
  });
});
