// Seeds a demo clinic with about 40 synthetic orthodontic patients covering every case phase and
// follow-up state, from lib/demo-seed.json (the same dataset the demo mode uses). All data is
// fabricated; phone numbers start with 90000.
//
// Usage: DANTSEVA_SEED_CONFIRM=<project ref> node scripts/seed.mjs
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env. It writes to that project,
// so it prints the target host and refuses to run unless DANTSEVA_SEED_CONFIRM equals the project
// ref (the first label of the host). The demo doctor password comes from DANTSEVA_SEED_PASSWORD
// (at least 12 characters) or is generated and printed once.

import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

function loadEnv() {
  let text = "";
  try {
    text = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  } catch {
    try {
      text = readFileSync(new URL("../.env", import.meta.url), "utf8");
    } catch {}
  }
  text = text.replace(/\r\n/g, "\n");
  for (const line of text.split("\n")) {
    const match = line.match(/^([A-Z_]+)=(.*)$/);
    if (!match) continue;
    const value = match[2].trim().replace(/^(["'])(.*)\1$/, "$2");
    process.env[match[1]] ??= value;
  }
}
loadEnv();

for (const name of ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY"]) {
  if (!process.env[name]) {
    console.error(`Missing ${name}: set it in .env.local or .env (or the environment).`);
    process.exit(1);
  }
}

let host;
try {
  host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host;
} catch {
  console.error("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
  process.exit(1);
}
const projectRef = host.split(".")[0];
console.log(`Target project: ${host}`);
if (process.env.DANTSEVA_SEED_CONFIRM !== projectRef) {
  console.error(`Refusing to seed: this writes synthetic data to ${host}. Set DANTSEVA_SEED_CONFIRM=${projectRef} (the project ref) to proceed.`);
  process.exit(1);
}

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_EMAIL = "demo.doctor@dantseva.test";
const envPassword = process.env.DANTSEVA_SEED_PASSWORD;
if (envPassword !== undefined && envPassword.length < 12) {
  console.error("DANTSEVA_SEED_PASSWORD must be at least 12 characters.");
  process.exit(1);
}
const DEMO_PASSWORD = envPassword ?? randomBytes(18).toString("base64url");
const SPEC = JSON.parse(readFileSync(new URL("../lib/demo-seed.json", import.meta.url), "utf8"));

// Clinic date in IST, as a UTC-midnight Date so day arithmetic is exact.
function clinicToday() {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
const TODAY = clinicToday();
const shift = (date, days) => new Date(date.getTime() + days * 86400000);
const iso = (date) => date.toISOString().slice(0, 10);
const day = (ago) => iso(shift(TODAY, -ago));
const check = (label, { error }) => {
  if (error) throw new Error(`${label}: ${error.message}`);
};

async function findDemoUser() {
  const perPage = 200;
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const found = data.users.find((u) => u.email === DEMO_EMAIL);
    if (found) return found;
    if (data.users.length < perPage) return null;
  }
}

// The clinic, profile and default schedule for a user. create_clinic_and_profile() reads auth.uid(),
// which is null under the secret key (and it is granted to authenticated only), so the same rows
// are inserted directly.
async function setupClinic(userId) {
  const { data: clinic, error: clinicError } = await supabase.from("clinics").insert({ name: "Demo Clinic" }).select("id").single();
  if (clinicError) throw clinicError;
  check("profile", await supabase.from("profiles").insert({ id: userId, clinic_id: clinic.id, full_name: "Dr. Demo", role: "doctor" }));

  const { data: template, error: templateError } = await supabase
    .from("schedule_templates").insert({ clinic_id: clinic.id, name: "Orthodontic schedule", is_default: true }).select("id").single();
  if (templateError) throw templateError;
  const items = [
    ["progress_records", "Progress records", "records", "start", 300, 390, false, 10],
    ["final_records", "Final records", "records", "debond", 0, 14, false, 20],
    ["retention_1m", "Retainer check, 1 month", "visit", "debond", 28, 42, true, 30],
    ["retention_3m", "Retainer check, 3 months", "visit", "debond", 84, 105, true, 40],
    ["retention_6m", "Retainer check, 6 months", "visit", "debond", 175, 196, true, 50],
    ["retention_12m", "Retainer check, 12 months", "visit", "debond", 358, 379, true, 60],
    ["retention_24m", "Retainer check, 24 months", "visit", "debond", 723, 744, true, 70],
  ];
  check("template items", await supabase.from("schedule_template_items").insert(
    items.map(([code, name, kind, anchor, from, to, critical, sort]) => ({
      template_id: template.id, code, name, kind, anchor, offset_start_days: from, offset_end_days: to, is_critical: critical, sort_order: sort,
    })),
  ));
  return clinic.id;
}

// Returns { clinicId, passwordSet }; passwordSet is true only when this run created the user.
async function ensureClinic() {
  const existing = await findDemoUser();
  if (existing) {
    const { data: profile, error } = await supabase.from("profiles").select("clinic_id").eq("id", existing.id).maybeSingle();
    if (error) throw error;
    if (profile) {
      console.log(`Demo doctor already exists (clinic ${profile.clinic_id}); its password is unchanged.`);
      return { clinicId: profile.clinic_id, passwordSet: false };
    }
    console.log("Demo doctor exists without a clinic (an earlier run stopped early); completing setup.");
    return { clinicId: await setupClinic(existing.id), passwordSet: false };
  }

  const { data: created, error } = await supabase.auth.admin.createUser({ email: DEMO_EMAIL, password: DEMO_PASSWORD, email_confirm: true });
  if (error) throw error;
  return { clinicId: await setupClinic(created.user.id), passwordSet: true };
}

// Inserts one patient with its case, visits, events and contacts; throws on the first failure.
// `track` receives the patient id as soon as it exists so the caller can clean up.
async function seedPatient(s, clinicId, items, track) {
  const dob = iso(new Date(Date.UTC(TODAY.getUTCFullYear() - s.ageYears, TODAY.getUTCMonth(), TODAY.getUTCDate() - s.sinceBday)));
  const { data: patient, error: patientError } = await supabase.from("patients").insert({
    clinic_id: clinicId, clinic_patient_no: `OR-${s.key.slice(-2)}`, name: s.name, phone: s.phone, date_of_birth: dob, sex: s.sex,
    guardian_name: s.guardian?.name ?? null, guardian_relation: s.guardian?.relation ?? null, guardian_phone: s.guardian?.phone ?? null,
    status: s.status,
  }).select("id").single();
  if (patientError) throw new Error(`patient: ${patientError.message}`);
  track(patient.id);

  const closed = s.phase === "completed" || s.phase === "discontinued";
  const { data: kase, error: caseError } = await supabase.from("cases").insert({
    clinic_id: clinicId, patient_id: patient.id, phase: s.phase, appliance_type: s.appliance,
    aligner_brand: s.appliance === "clear_aligners" ? "Synthetic Aligners" : null, aligner_total_trays: s.alignerTotal,
    tray_change_days: s.trayDays, recall_weeks: s.recall,
    consultation_date: s.consultAgo === null ? null : day(s.consultAgo), start_date: s.startAgo === null ? null : day(s.startAgo),
    debond_date: s.debondAgo === null ? null : day(s.debondAgo), closed_date: closed ? day(s.closedAgo ?? 0) : null,
    retainer_upper: s.retainers?.upper ?? null, retainer_lower: s.retainers?.lower ?? null,
    discontinued_reason: s.phase === "discontinued" ? s.reason : null,
  }).select("id").single();
  if (caseError) throw new Error(`case: ${caseError.message}`);

  if (s.visits.length) {
    check("visits", await supabase.from("visits").insert(s.visits.map((v) => ({
      clinic_id: clinicId, patient_id: patient.id, case_id: kase.id, visit_date: day(v.ago), visit_type: v.type,
      upper_wire: v.upper ?? null, lower_wire: v.lower ?? null, aligner_tray: v.tray ?? null, trays_given_through: v.given ?? null,
      next_visit_date: v.next === null ? null : iso(shift(TODAY, v.next)),
    }))));
  }

  // One event per template item whose anchor is known; items already in `done` are completed.
  const anchors = { start: s.startAgo, debond: s.debondAgo };
  const events = items.filter((item) => anchors[item.anchor] !== null).map((item) => {
    const base = shift(TODAY, -anchors[item.anchor]);
    const dueFrom = iso(shift(base, item.offset_start_days));
    const done = s.done.includes(item.code);
    return {
      clinic_id: clinicId, patient_id: patient.id, case_id: kase.id, template_item_id: item.id, name: item.name, kind: item.kind,
      due_from: dueFrom, due_to: iso(shift(base, item.offset_end_days)),
      completed_at: done ? `${dueFrom}T05:00:00.000Z` : null, skipped_reason: !done && closed ? "case_closed" : null,
    };
  });
  if (events.length) check("care events", await supabase.from("care_events").insert(events));

  if (s.contacts.length) {
    check("contacts", await supabase.from("contact_log").insert(s.contacts.map((c) => ({
      clinic_id: clinicId, patient_id: patient.id, channel: c.channel, outcome: c.outcome, created_at: `${day(c.ago)}T06:00:00.000Z`,
    }))));
  }
}

async function main() {
  const { clinicId, passwordSet } = await ensureClinic();

  const { count, error: countError } = await supabase.from("patients").select("*", { count: "exact", head: true }).eq("clinic_id", clinicId);
  if (countError) throw new Error(`patient count: ${countError.message}`);
  if (count > 0) {
    console.log(`Clinic already has ${count} patients; skipping (the seed is not additive, delete them first to reseed).`);
    return 0;
  }

  const { data: template, error: templateError } = await supabase.from("schedule_templates").select("id").eq("clinic_id", clinicId).eq("is_default", true).single();
  if (templateError) throw new Error(`schedule template: ${templateError.message}`);
  const { data: items, error: itemsError } = await supabase.from("schedule_template_items").select("*").eq("template_id", template.id);
  if (itemsError) throw new Error(`template items: ${itemsError.message}`);

  console.log("Seeding synthetic patients...");
  let created = 0;
  const failures = [];
  for (const s of SPEC) {
    let patientId = null;
    try {
      await seedPatient(s, clinicId, items, (id) => { patientId = id; });
      created++;
    } catch (err) {
      failures.push(`${s.name}: ${err.message}`);
      console.error(`Failed to seed ${s.name}: ${err.message}`);
      // Deleting the patient cascades to its cases, visits, events and contacts.
      if (patientId) {
        const { error } = await supabase.from("patients").delete().eq("id", patientId);
        if (error) failures.push(`${s.name}: cleanup failed (${error.message})`);
      }
    }
  }

  console.log(`Seeded ${created} of ${SPEC.length} synthetic patients into clinic ${clinicId}.`);
  if (passwordSet) {
    console.log(`Sign in at /login with ${DEMO_EMAIL}`);
    console.log(envPassword ? "Password: the value of DANTSEVA_SEED_PASSWORD." : `Generated password (shown once): ${DEMO_PASSWORD}`);
  }
  if (failures.length) {
    console.error(`${failures.length} problem(s):\n  ${failures.join("\n  ")}`);
    return 1;
  }
  return 0;
}

main().then((code) => process.exit(code), (err) => {
  console.error(err);
  process.exit(1);
});
