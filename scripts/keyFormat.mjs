// Pure format check for Supabase keys: new sb_* prefixes or legacy JWTs.
// Returns an error message, or null when the key fits the expected kind.
// kind: "publishable" (browser-safe) or "secret" (server-only).
const PREFIX = { publishable: "sb_publishable_", secret: "sb_secret_" };
const JWT_ROLE = { publishable: "anon", secret: "service_role" };

export const jwtRole = (key) => {
  try {
    return JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role;
  } catch {
    return null;
  }
};

export function keyFormatError(kind, key) {
  const other = kind === "publishable" ? "secret" : "publishable";
  if (key.startsWith(PREFIX[kind])) return null;
  if (key.startsWith(PREFIX[other])) return `value is a ${other} key, expected a ${kind} key`;
  const role = jwtRole(key);
  if (role === JWT_ROLE[kind]) return null;
  if (role) return `JWT role is ${role}, expected ${JWT_ROLE[kind]}`;
  return `unrecognised key format, expected ${PREFIX[kind]}... or a ${JWT_ROLE[kind]} JWT`;
}
