import { expect, test } from "@playwright/test";
import { clinicDate, demoSignIn, PATIENT, PATIENT_NAME } from "./helpers/demo";

/** The orthodontic core in demo mode (DEMO_MODE=1): Today, registering a minor, logging a visit, the case page. */

test("Today shows the five worklist sections", async ({ page }) => {
  await demoSignIn(page);
  await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
  for (const name of ["Due today", "Overdue", "Retention checks", "Aligners running out", "Waiting to start"]) {
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  }
});

test("register a minor with a guardian and land on the case page", async ({ page }) => {
  await demoSignIn(page);
  await page.goto("/patients/new");
  const name = `E2E Minor ${Date.now()}`;
  await page.getByLabel("Full name", { exact: true }).fill(name);

  // Under 18 and no guardian: the form refuses.
  await page.getByLabel("Date of birth", { exact: true }).fill(clinicDate(0, 12));
  await page.getByRole("button", { name: "Register patient", exact: true }).click();
  await expect(page.locator("#guardianName-error")).toBeVisible();

  await page.getByLabel("Guardian name", { exact: true }).fill("E2E Guardian");
  await page.getByLabel("Relation", { exact: true }).fill("Mother");
  await page.getByLabel("Guardian mobile", { exact: true }).fill("9000099001");
  await page.getByRole("button", { name: "Register patient", exact: true }).click();

  await page.waitForURL(/\/patients\/(?!new)[^/]+$/);
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Current case" })).toBeVisible();
});

test("log an adjustment visit with the next visit and see it on the case page", async ({ page }) => {
  await demoSignIn(page);
  await page.goto(`/patients/${PATIENT}`);
  await expect(page.getByRole("heading", { name: PATIENT_NAME, level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Current case" })).toBeVisible();

  await expect(page.getByRole("radio", { name: "Adjustment" })).toBeChecked();
  const next = page.getByLabel("Next visit (required)", { exact: true });
  await expect(next).not.toHaveValue("");

  // The next visit is required: clearing it is caught in the form, before anything is sent.
  await next.fill("");
  await page.getByRole("button", { name: "Save visit", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Book the next visit" })).toBeVisible();
  await expect(next).toBeFocused();

  const nextDate = clinicDate(42);
  await next.fill(nextDate);
  const note = `E2E adjustment ${Date.now()}`;
  await page.locator("textarea[name=notes]").fill(note);
  await page.getByRole("button", { name: "Save visit", exact: true }).click();

  await expect(page.getByText(note)).toBeVisible();
  await page.reload();
  await expect(page.getByText(note)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Visit history" })).toBeVisible();
});
