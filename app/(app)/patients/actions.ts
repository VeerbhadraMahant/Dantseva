"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, isDemoActive } from "@/lib/auth";
import { generateCaseSchedule, type ScheduleTemplateItem } from "@/lib/schedule";
import { todayInClinicTimezone, toISODate } from "@/lib/today";
import { normalizeIndianPhone } from "@/lib/whatsapp";
import { patientFieldErrors } from "@/lib/actionBoundary";
import { addDemoPatient, getDemoStore, type DemoCaseInput } from "@/lib/demo-data";
import { defaultRecallWeeks, validatePatientInput, type CasePhase, type PatientInput } from "@/lib/ortho";
import { getT } from "@/lib/i18n/server";
import { readDentalCase } from "@/lib/dental";
import { getDisabledTreatments } from "@/lib/dental-settings";
import type { MessageKey } from "@/lib/i18n/messages";

import type { ActionResult } from "@/app/(app)/patients/[id]/actions";

export type { ActionResult };
/** fieldErrors maps form field names to translated messages. */
export type CreatePatientResult = ActionResult & { fieldErrors?: Record<string, string> };

const CREATE_PHASES: readonly CasePhase[] = ["consultation", "records", "awaiting_start", "active"];

function escapeSearchPattern(value: string): string {
  return value.replace(/[\\%_*]/g, (character) => "\\" + character);
}

function normalizedName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

function normalizedPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  return normalizeIndianPhone(phone) ?? phone.replace(/\D/g, "");
}

const text = (fd: FormData, key: string): string | null => {
  const v = fd.get(key);
  return typeof v === "string" && v.trim() ? v.trim() : null;
};
/** Digits only, or null when the field is empty or not a whole number. */
const whole = (fd: FormData, key: string): number | null => {
  const v = text(fd, key);
  return v !== null && /^\d+$/.test(v) ? Number(v) : null;
};
/** Empty is fine; otherwise a real calendar date. */
const isoDate = (v: string | null) => v === null || z.iso.date().safeParse(v).success;
/** An optional whole-number field whose bounds match the database checks. */
const outOfRange = (fd: FormData, key: string, min: number, max: number): boolean => {
  if (text(fd, key) === null) return false;
  const n = whole(fd, key);
  return n === null || n < min || n > max;
};

export async function createPatient(_prev: CreatePatientResult, formData: FormData): Promise<CreatePatientResult> {
  const { t } = await getT();
  const today = todayInClinicTimezone();
  const patient: PatientInput = {
    name: text(formData, "name") ?? "",
    dateOfBirth: text(formData, "dateOfBirth"),
    sex: text(formData, "sex"),
    phone: text(formData, "phone"),
    guardianName: text(formData, "guardianName"),
    guardianRelation: text(formData, "guardianRelation"),
    guardianPhone: text(formData, "guardianPhone"),
    referredBy: text(formData, "referredBy"),
    clinicPatientNo: text(formData, "clinicPatientNo"),
  };
  const phase = (text(formData, "phase") ?? "consultation") as CasePhase;
  const dental = readDentalCase(formData);
  if (!dental) return { error: t("dental.invalid") };
  const ortho = dental.specialty === "orthodontics";
  const applianceType = ortho ? text(formData, "applianceType") ?? "" : "none";
  const consultationDate = text(formData, "consultationDate");
  const startDate = text(formData, "startDate");
  const problemNotes = text(formData, "problemNotes");
  const planNotes = text(formData, "planNotes");

  const aligner = applianceType === "clear_aligners";
  const keys: Record<string, string> = {
    ...validatePatientInput(patient, today),
    ...patientFieldErrors({ ...patient }),
  };
  if (applianceType.length > 40) keys.applianceType = "patients.error.textLong";
  if (problemNotes && problemNotes.length > 2000) keys.problemNotes = "patients.error.textLong";
  if (planNotes && planNotes.length > 2000) keys.planNotes = "patients.error.textLong";
  if ((text(formData, "alignerBrand")?.length ?? 0) > 100) keys.alignerBrand = "patients.error.textLong";
  if (outOfRange(formData, "recallWeeks", 1, 26)) keys.recallWeeks = "patients.error.recallWeeks";
  if (aligner && outOfRange(formData, "alignerTotalTrays", 1, 200)) keys.alignerTotalTrays = "patients.error.alignerTrays";
  if (aligner && outOfRange(formData, "trayChangeDays", 1, 60)) keys.trayChangeDays = "patients.error.trayChangeDays";
  if (!CREATE_PHASES.includes(phase)) keys.phase = "patients.error.phase";
  if (!applianceType) keys.applianceType = "patients.error.appliance";
  if (!isoDate(consultationDate)) keys.consultationDate = "patients.error.dateInvalid";
  if (!isoDate(startDate)) keys.startDate = "patients.error.dateInvalid";
  else if (phase === "active" && !startDate) keys.startDate = "patients.error.startDateRequired";
  const failed = Object.entries(keys);
  if (failed.length) {
    return {
      error: t(failed[0][1] as MessageKey),
      fieldErrors: Object.fromEntries(failed.map(([k, v]) => [k, t(v as MessageKey)])),
    };
  }

  const recallWeeks = whole(formData, "recallWeeks") || defaultRecallWeeks(applianceType);
  const caseInput: DemoCaseInput = {
    ...dental,
    problemNotes,
    planNotes,
    phase,
    applianceType,
    consultationDate,
    startDate,
    recallWeeks,
    ...(aligner
      ? {
          alignerBrand: text(formData, "alignerBrand"),
          alignerTotalTrays: whole(formData, "alignerTotalTrays"),
          trayChangeDays: whole(formData, "trayChangeDays") || 14,
        }
      : {}),
  };

  const name = normalizedName(patient.name);
  const phone = normalizedPhone(patient.phone);
  const matchesRegistration = (p: { name: string; phone?: string | null }) =>
    Boolean(phone && name === normalizedName(p.name) && phone === normalizedPhone(p.phone));
  const done = (id: string): never => {
    revalidatePath("/(app)", "layout");
    revalidatePath("/patients");
    revalidatePath("/today");
    revalidatePath("/calls");
    redirect(`/patients/${id}`);
  };
  const mapError = (message: string, code?: string): CreatePatientResult => {
    if (code === "23505" && /card_no_uniq/.test(message)) return { error: t("patients.error.duplicateCardNo") };
    if (message.includes("guardian_required")) return { error: t("patients.error.guardianName") };
    if (message.includes("dob_in_future")) return { error: t("patients.error.dobFuture") };
    if (message.includes("name_required")) return { error: t("patients.error.name") };
    console.error("createPatient error:", message);
    return { error: t("patients.error.createFailed") };
  };

  const cookieStore = await cookies();
  try {
    if ((await getDisabledTreatments()).includes(dental.treatment)) return { error: t("dental.disabled") };
  } catch {
    return { error: t("patients.error.dbConnection") };
  }
  if (isDemoActive(cookieStore)) {
    if (getDemoStore().patients.some((p) => (p.status ?? "active") === "active" && matchesRegistration(p))) {
      return { error: t("patients.error.duplicate") };
    }
    let id: string;
    try {
      id = addDemoPatient(patient, caseInput);
    } catch (err) {
      return mapError(err instanceof Error ? err.message : "", (err as { code?: string }).code);
    }
    return done(id);
  }

  let patientId: string;
  try {
    const [supabase, me] = await Promise.all([createClient(), getCurrentUser()]);
    if (phone) {
      const pattern = escapeSearchPattern(name).replaceAll(" ", "%");
      const { data: matches, error } = await supabase.from("patients").select("name, phone")
        .eq("clinic_id", me.clinicId).eq("status", "active").ilike("name", `%${pattern}%`);
      if (error) return { error: t("patients.error.dbConnection") };
      if (matches?.some(matchesRegistration)) return { error: t("patients.error.duplicate") };
    }

    // The default template's real item ids; events exist now only for anchors already known.
    const { data: items, error: itemsError } = ortho ? await supabase
      .from("schedule_template_items")
      .select("id, code, name, kind, anchor, offset_start_days, offset_end_days, is_critical, schedule_templates!inner(is_default)")
      .eq("schedule_templates.is_default", true) : { data: [], error: null };
    if (itemsError) return { error: t("patients.error.dbConnection") };
    const template: ScheduleTemplateItem[] = (items ?? []).map((i) => ({
      id: i.id,
      code: i.code,
      name: i.name,
      kind: i.kind as "visit" | "records",
      anchor: i.anchor as "start" | "debond",
      offsetStartDays: i.offset_start_days,
      offsetEndDays: i.offset_end_days,
      isCritical: i.is_critical,
    }));
    const careEvents = generateCaseSchedule({ startDate, debondDate: null }, template, new Set(), today).map((e) => ({
      template_item_id: e.templateItemId,
      name: e.name,
      kind: e.kind,
      due_from: toISODate(e.dueFrom),
      due_to: toISODate(e.dueTo),
      skipped_reason: e.skippedReason,
    }));

    const { data, error } = await supabase.rpc("create_patient_with_case", {
      p_patient: {
        name: patient.name,
        date_of_birth: patient.dateOfBirth,
        sex: patient.sex,
        phone: patient.phone,
        guardian_name: patient.guardianName,
        guardian_relation: patient.guardianRelation,
        guardian_phone: patient.guardianPhone,
        referred_by: patient.referredBy,
        clinic_patient_no: patient.clinicPatientNo,
      },
      p_case: {
        ...dental,
        problem_notes: problemNotes,
        plan_notes: planNotes,
        phase,
        appliance_type: applianceType,
        consultation_date: consultationDate,
        start_date: startDate,
        recall_weeks: recallWeeks,
        aligner_brand: caseInput.alignerBrand ?? null,
        aligner_total_trays: caseInput.alignerTotalTrays ?? null,
        tray_change_days: caseInput.trayChangeDays ?? null,
      },
      p_care_events: careEvents,
    });
    if (error || !data) return mapError(error?.message ?? "", error?.code);
    patientId = data;
  } catch (err) {
    return mapError(err instanceof Error ? err.message : "");
  }
  return done(patientId);
}

export async function resolvePatientCard(raw: string): Promise<string | null> {
  let reference = raw.trim();
  if (!reference || reference.length > 2048) return null;
  const urlMatch = reference.match(/(?:^|https?:\/\/[^/]+)\/patients\/([^/?#]+)/i);
  if (urlMatch) {
    try {
      reference = decodeURIComponent(urlMatch[1]);
    } catch {
      return null;
    }
  } else if (reference.startsWith("{")) {
    try {
      const data: unknown = JSON.parse(reference);
      if (!data || typeof data !== "object" || !("id" in data) || typeof data.id !== "string") return null;
      reference = data.id.trim();
    } catch {
      return null;
    }
  }
  if (!reference || reference.length > 80) return null;

  const me = await getCurrentUser();
  if (me.isDemo) {
    const referenceLower = reference.toLowerCase();
    const patients = getDemoStore().patients;
    const idMatch = patients.find((patient) => patient.id === reference);
    if (idMatch) return idMatch.id;
    const matches = patients.filter((patient) => patient.clinicPatientNo?.toLowerCase() === referenceLower);
    return matches.length === 1 ? matches[0].id : null;
  }

  const supabase = await createClient();
  if (z.uuid().safeParse(reference).success) {
    const { data, error } = await supabase.from("patients").select("id")
      .eq("clinic_id", me.clinicId).eq("id", reference).maybeSingle();
    if (error) throw error;
    if (data) return data.id;
  }
  const exactCard = escapeSearchPattern(reference);
  const { data, error } = await supabase.from("patients").select("id")
    .eq("clinic_id", me.clinicId).ilike("clinic_patient_no", exactCard).limit(2);
  if (error) throw error;
  return data?.length === 1 ? data[0].id : null;
}
