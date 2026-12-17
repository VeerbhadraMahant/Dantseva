import { expect, test } from "@playwright/test";
import { clinicDate } from "./helpers/demo";

/**
 * Live-database smoke: real Supabase sign-in, then the multispecialty flow.
 * Skipped unless LIVE_E2E_EMAIL and LIVE_E2E_PASSWORD are set, so the demo suite never writes to a real project.
 * It writes one synthetic patient named "E2E Live <timestamp>"; delete those afterwards (see e2e/README.md).
 */
const email = process.env.LIVE_E2E_EMAIL;
const password = process.env.LIVE_E2E_PASSWORD;

test.skip(!email || !password, "set LIVE_E2E_EMAIL and LIVE_E2E_PASSWORD to run against a real Supabase project");

test("live: sign in, register a patient with two treatments, log visits, open the report", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#email").fill(email!);
  await page.locator("#password").fill(password!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL("**/today");
  await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();

  await page.goto("/patients/new");
  const name = `E2E Live ${Date.now()}`;
  await page.getByLabel("Full name", { exact: true }).fill(name);
  await page.getByLabel("Specialty", { exact: true }).selectOption("endodontics");
  await page.getByLabel("Treatment", { exact: true }).selectOption("root_canal");
  await page.getByRole("button", { name: "Tooth 36", exact: true }).click();
  await page.getByRole("button", { name: "Register patient" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  const patientUrl = page.url();
  const endo = page.getByRole("link", { name: /Endodontics.*Root canal treatment.*36/ });
  await expect(endo).toBeVisible();

  await page.getByText("Procedure", { exact: true }).click();
  await page.locator("textarea[name=notes]").fill("Live endodontic visit");
  await page.locator("input[name=nextVisitDate]").fill(clinicDate(0));
  await page.getByRole("button", { name: "Save visit", exact: true }).click();
  await expect(page.getByText("Live endodontic visit", { exact: true })).toBeVisible();

  await page.getByText("Open a new case", { exact: true }).click();
  await page.getByLabel("Specialty", { exact: true }).selectOption("prosthodontics");
  await page.getByLabel("Treatment", { exact: true }).selectOption("crown");
  await page.getByRole("button", { name: "Tooth 36", exact: true }).click();
  await page.getByRole("button", { name: "Open case", exact: true }).click();
  await page.waitForURL(/\?case=/);
  await expect(page.getByRole("link", { name: /Prosthodontics.*Crown.*36/ })).toBeVisible();
  await page.getByText("Review", { exact: true }).click();
  await page.locator("textarea[name=notes]").fill("Live crown review");
  await page.locator("input[name=nextVisitDate]").fill(clinicDate(7));
  await page.getByRole("button", { name: "Save visit", exact: true }).click();
  await expect(page.getByText("Live crown review", { exact: true })).toBeVisible();

  // Survives a reload: the data came from Supabase, not client state.
  await page.goto(patientUrl);
  await endo.click();
  await expect(page.getByText("Live endodontic visit", { exact: true })).toBeVisible();

  await page.goto(patientUrl + "/report");
  const report = page.locator("main");
  await expect(report).toContainText("Endodontics");
  await expect(report).toContainText("Prosthodontics");
});
