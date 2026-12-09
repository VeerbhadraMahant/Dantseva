import type { Page } from "@playwright/test";

/** Demo-mode sign in (server needs DEMO_MODE=1). */
export async function demoSignIn(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Demo sign in" }).click();
  await page.waitForURL("**/today");
}

/** Ishaan Iyer in lib/demo-seed.json: 14, active metal braces, with a guardian and visit history. */
export const PATIENT = "demo-p11";
export const PATIENT_NAME = "Ishaan Iyer";

/** YYYY-MM-DD in the clinic timezone, `days` from today (negative for the past). */
export function clinicDate(days = 0, years = 0): string {
  const now = new Date(Date.now() + days * 86400000);
  const [y, m, d] = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).split("-").map(Number);
  return `${String(y - years).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
