"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getT } from "@/lib/i18n/server";
import { setDemoDoctorProfile, setDemoDisabledTreatments } from "@/lib/demo-data";
import { TREATMENTS } from "@/lib/dental";
import { DEFAULT_ORTHO_SCHEDULE } from "@/lib/schedule";
import { genericError } from "@/lib/actionBoundary";

import type { ActionResult } from "@/app/(app)/patients/[id]/actions";

export type { ActionResult };

export async function updateDentalServices(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const [{ t }, me] = await Promise.all([getT(), getCurrentUser()]);
  if (me.role !== "doctor") return { error: t("settings.error.doctorOnly") };
  const enabled = new Set(form.getAll("enabled").map(String));
  if (!enabled.size) return { error: t("dental.empty") };
  if ([...enabled].some((id) => !TREATMENTS.includes(id))) return { error: t("dental.invalid") };
  const disabled = TREATMENTS.filter((id) => !enabled.has(id));
  if (me.isDemo) {
    setDemoDisabledTreatments(disabled);
  } else {
    const supabase = await createClient();
    const { data, error } = await supabase.from("clinics").update({ disabled_treatments: disabled })
      .eq("id", me.clinicId).select("id").maybeSingle();
    if (error || !data) return { error: t("settings.error.saveFailed") };
  }
  revalidatePath("/(app)", "layout");
  return { error: null };
}

/** Logs the raw database error server-side; the user sees a translated message. */
const saveFailed = (err: unknown, t: Parameters<typeof genericError>[2]) =>
  genericError("settings", err, t, "settings.error.saveFailed");

/** Doctor-only guard for live clinic settings. */
async function requireDoctor(t: Awaited<ReturnType<typeof getT>>["t"]): Promise<
  | { supabase: Awaited<ReturnType<typeof createClient>>; profile: { id: string; clinic_id: string; role: CurrentUser["role"] }; error: null }
  | { supabase: null; profile: null; error: string }
> {
  const me = await getCurrentUser();
  if (me.isDemo) {
    return { supabase: null, profile: null, error: t("settings.error.demo") };
  }
  if (me.role !== "doctor") {
    return { supabase: null, profile: null, error: t("settings.error.doctorOnly") };
  }
  const supabase = await createClient();
  return { supabase, profile: { id: me.userId, clinic_id: me.clinicId, role: me.role }, error: null };
}

const doctorProfileSchema = z.object({
  fullName: z.string().trim().min(2),
  degree: z.string().trim(),
  yearsOfExperience: z.string().trim()
    .transform((value) => value === "" ? null : Number(value))
    .pipe(z.int32().nonnegative().nullable()),
});

export async function updateDoctorProfile(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const [{ t }, me] = await Promise.all([getT(), getCurrentUser()]);
  if (me.role !== "doctor") return { error: t("settings.error.doctorOnly") };
  const parsed = doctorProfileSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { error: t(parsed.error.issues[0].path[0] === "fullName" ? "settings.profile.invalidName" : "settings.profile.invalid") };
  }

  const { fullName, degree, yearsOfExperience } = parsed.data;
  if (me.isDemo) {
    setDemoDoctorProfile({ fullName, degree: degree || null, yearsOfExperience });
  } else {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("profiles")
      .update({ full_name: fullName, degree: degree || null, years_of_experience: yearsOfExperience })
      .eq("id", me.userId)
      .eq("clinic_id", me.clinicId)
      .eq("role", "doctor")
      .select("id")
      .maybeSingle();

    if (error || !updated) return { error: t("settings.profile.saveFailed") };
  }
  revalidatePath("/(app)", "layout");
  revalidatePath("/settings");
  return { error: null };
}

const clinicDetailsSchema = (msg: string) => z.object({
  name: z.string().min(2, msg),
  city: z.string().optional(),
  phone: z.string().optional(),
});

export async function updateClinicDetails(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const { supabase, profile, error } = await requireDoctor(t);
  if (error || !profile) return { error };

  const parsed = clinicDetailsSchema(t("settings.error.clinicName")).safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error: updateError } = await supabase
    .from("clinics")
    .update({ name: parsed.data.name, city: parsed.data.city || null, phone: parsed.data.phone || null })
    .eq("id", profile.clinic_id);

  if (updateError) return { error: saveFailed(updateError, t) };
  revalidatePath("/settings");
  revalidatePath("/patients");
  revalidatePath("/today");
  revalidatePath("/calls");
  return { error: null };
}

const riskThresholdsSchema = z.object({
  riskAtRiskDays: z.coerce.number().int().positive().max(90),
  riskLostDays: z.coerce.number().int().positive().max(180),
  waitingStartDays: z.coerce.number().int().min(1).max(365),
});

export async function updateRiskThresholds(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const { supabase, profile, error } = await requireDoctor(t);
  if (error || !profile) return { error };

  const parsed = riskThresholdsSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: t("settings.error.thresholdNumber") };
  if (parsed.data.riskLostDays <= parsed.data.riskAtRiskDays) {
    return { error: t("settings.error.thresholdOrder") };
  }

  const { error: updateError } = await supabase
    .from("clinics")
    .update({
      risk_at_risk_days: parsed.data.riskAtRiskDays,
      risk_lost_days: parsed.data.riskLostDays,
      waiting_start_days: parsed.data.waitingStartDays,
    })
    .eq("id", profile.clinic_id);

  if (updateError) return { error: saveFailed(updateError, t) };
  revalidatePath("/settings");
  revalidatePath("/patients");
  revalidatePath("/today");
  revalidatePath("/calls");
  return { error: null };
}

const messageTemplatesSchema = z.object({
  lang: z.enum(["en", "hi", "mr"]).default("en"),
  defaultLang: z.enum(["en", "hi", "mr"]).optional(),
  overdue: z.string().max(500).optional(),
  due_soon: z.string().max(500).optional(),
  at_risk: z.string().max(500).optional(),
  lost: z.string().max(500).optional(),
});

export async function updateMessageTemplates(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const { supabase, profile, error } = await requireDoctor(t);
  if (error || !profile) return { error };

  const parsed = messageTemplatesSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: t("settings.error.templateInvalid") };

  // Fetch current clinic message_templates to merge
  const { data: clinic } = await supabase
    .from("clinics")
    .select("message_templates")
    .eq("id", profile.clinic_id)
    .single();

  const current = (clinic?.message_templates ?? {}) as Record<string, unknown>;
  const activeLang = parsed.data.lang;

  // Store non-empty templates for this language
  const langOverrides: Record<string, string> = {};
  if (parsed.data.overdue?.trim()) langOverrides.overdue = parsed.data.overdue.trim();
  if (parsed.data.due_soon?.trim()) langOverrides.due_soon = parsed.data.due_soon.trim();
  if (parsed.data.at_risk?.trim()) langOverrides.at_risk = parsed.data.at_risk.trim();
  if (parsed.data.lost?.trim()) langOverrides.lost = parsed.data.lost.trim();

  const merged = {
    ...current,
    [activeLang]: langOverrides,
    default_lang: parsed.data.defaultLang || current.default_lang || "en",
  };

  const { error: updateError } = await supabase
    .from("clinics")
    .update({ message_templates: merged as unknown as NonNullable<import("@/lib/supabase/types").Json> })
    .eq("id", profile.clinic_id);

  if (updateError) return { error: saveFailed(updateError, t) };
  revalidatePath("/settings");
  revalidatePath("/calls");
  return { error: null };
}

const scheduleItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  anchor: z.enum(["start", "debond"]),
  offsetStartDays: z.coerce.number().int().min(0).max(3650),
  offsetEndDays: z.coerce.number().int().min(0).max(3650),
  isCritical: z.string().optional().transform((v) => v === "on"),
});

export async function updateScheduleItem(id: string, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const { supabase, profile, error } = await requireDoctor(t);
  if (error || !profile) return { error };

  const parsed = scheduleItemSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!z.uuid().safeParse(id).success || !parsed.success) return { error: t("settings.error.scheduleInvalid") };
  if (parsed.data.offsetEndDays < parsed.data.offsetStartDays) {
    return { error: t("settings.error.scheduleOrder") };
  }

  // RLS scopes the update to the doctor's own clinic; .select() detects a row that was not touched.
  const { data: updated, error: updateError } = await supabase
    .from("schedule_template_items")
    .update({
      name: parsed.data.name,
      anchor: parsed.data.anchor,
      offset_start_days: parsed.data.offsetStartDays,
      offset_end_days: parsed.data.offsetEndDays,
      is_critical: parsed.data.isCritical,
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (updateError) return { error: saveFailed(updateError, t) };
  if (!updated) return { error: t("settings.error.scheduleInvalid") };
  revalidatePath("/settings");
  revalidatePath("/patients");
  revalidatePath("/today");
  revalidatePath("/calls");
  return { error: null };
}

const MAX_OPTIONS = 40;
const MAX_OPTION_LENGTH = 40;

export async function updateOptionList(kind: "wires" | "appliances", values: string[]): Promise<ActionResult> {
  const { t } = await getT();
  const { supabase, profile, error } = await requireDoctor(t);
  if (error || !profile) return { error };

  if ((kind !== "wires" && kind !== "appliances") || !Array.isArray(values) || values.some((v) => typeof v !== "string")) {
    return { error: t("settings.error.optionsInvalid") };
  }
  const cleaned = [...new Map(values.map((v) => v.trim()).filter(Boolean).map((v) => [v.toLowerCase(), v])).values()];
  if (cleaned.length === 0) return { error: t("settings.error.optionsInvalid") };
  if (cleaned.length > MAX_OPTIONS) return { error: t("settings.error.optionsTooMany", { max: MAX_OPTIONS }) };
  if (cleaned.some((v) => v.length > MAX_OPTION_LENGTH)) {
    return { error: t("settings.error.optionsTooLong", { max: MAX_OPTION_LENGTH }) };
  }

  const { error: updateError } = await supabase
    .from("clinics")
    .update(kind === "wires" ? { wire_options: cleaned } : { appliance_options: cleaned })
    .eq("id", profile.clinic_id);

  if (updateError) return { error: saveFailed(updateError, t) };
  revalidatePath("/settings");
  return { error: null };
}

const inviteSchema = (msg: { email: string; name: string }) => z.object({
  email: z.email(msg.email),
  fullName: z.string().trim().min(2, msg.name),
});

export async function inviteStaff(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const { profile, error } = await requireDoctor(t);
  if (error || !profile) return { error };

  const parsed = inviteSchema({ email: t("settings.error.email"), name: t("settings.error.staffName") }).safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (await headers()).get("origin");
  const inviteUrl = siteUrl && URL.parse("/auth/staff-invite", siteUrl);
  if (!inviteUrl || !["https:", "http:"].includes(inviteUrl.protocol)) {
    return { error: t("settings.error.inviteUnavailable") };
  }
  const admin = createAdminClient();
  const inviteId = crypto.randomUUID();
  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
    redirectTo: inviteUrl.toString(),
    data: { dantseva_staff_invite: inviteId },
  });
  if (inviteError || !invited.user) return { error: genericError("settings invite", inviteError, t, "settings.error.createAccount") };
  // Supabase may return an existing unconfirmed account. Only attach or clean up a user created by this request.
  if (invited.user.user_metadata?.dantseva_staff_invite !== inviteId) {
    return { error: t("settings.error.inviteExisting") };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: invited.user.id,
    clinic_id: profile.clinic_id,
    full_name: parsed.data.fullName,
    role: "staff",
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(invited.user.id);
    return { error: genericError("settings invite profile", profileError, t, "settings.error.createAccount") };
  }

  revalidatePath("/settings");
  return { error: null };
}

export async function removeStaff(staffProfileId: string): Promise<ActionResult> {
  const { t } = await getT();
  const { supabase, profile, error } = await requireDoctor(t);
  if (error || !profile) return { error };

  // createAdminClient() bypasses RLS entirely, so this check is the only
  // thing standing between "delete my own clinic's staff" and "delete any
  // user account in the system" — it must happen with the RLS-scoped
  // client (profiles_select only returns rows in the caller's own clinic),
  // not the admin client.
  const { data: target } = await supabase.from("profiles").select("clinic_id, role").eq("id", staffProfileId).maybeSingle();
  if (!target || target.clinic_id !== profile.clinic_id) {
    return { error: t("settings.error.staffNotFound") };
  }
  if (target.role === "doctor") {
    return { error: t("settings.error.doctorRemove") };
  }

  const admin = createAdminClient();
  const { error: deleteError } = await admin.auth.admin.deleteUser(staffProfileId);
  if (deleteError) return { error: saveFailed(deleteError, t) };

  revalidatePath("/settings");
  return { error: null };
}

/**
 * Restore the standard thresholds and schedule: existing items (matched by code) are reset including kind,
 * missing ones are inserted. Items go first and thresholds last, so a failure part-way leaves the thresholds
 * untouched and running it again finishes the job.
 */
export async function applyDefaultOrthoSchedule(): Promise<ActionResult> {
  const { t } = await getT();
  const { supabase, profile, error } = await requireDoctor(t);
  if (error || !profile) return { error };

  const { data: template, error: tmplErr } = await supabase
    .from("schedule_templates")
    .select("id, schedule_template_items(id, code)")
    .eq("clinic_id", profile.clinic_id)
    .eq("is_default", true)
    .maybeSingle();
  if (tmplErr) return { error: saveFailed(tmplErr, t) };
  if (!template) return { error: t("settings.error.noTemplate") };

  const items = template.schedule_template_items || [];
  for (const [index, std] of DEFAULT_ORTHO_SCHEDULE.entries()) {
    const fields = {
      name: std.name,
      kind: std.kind,
      anchor: std.anchor,
      offset_start_days: std.offsetStartDays,
      offset_end_days: std.offsetEndDays,
      is_critical: std.isCritical,
      sort_order: (index + 1) * 10,
    };
    const existing = items.find((it) => it.code === std.code);
    const { error: itemErr } = existing
      ? await supabase.from("schedule_template_items").update(fields).eq("id", existing.id)
      : await supabase.from("schedule_template_items").insert({ ...fields, template_id: template.id, code: std.code });
    if (itemErr) return { error: saveFailed(itemErr, t) };
  }

  const { error: clinicErr } = await supabase
    .from("clinics")
    .update({ risk_at_risk_days: 7, risk_lost_days: 30, waiting_start_days: 30 })
    .eq("id", profile.clinic_id);
  if (clinicErr) return { error: saveFailed(clinicErr, t) };

  revalidatePath("/settings");
  revalidatePath("/patients");
  revalidatePath("/today");
  revalidatePath("/calls");
  return { error: null };
}

export async function resetMessageTemplatesToDefaults(): Promise<ActionResult> {
  const { t } = await getT();
  const { supabase, profile, error } = await requireDoctor(t);
  if (error || !profile) return { error };

  const { DEFAULT_TEMPLATES } = await import("@/lib/whatsapp");

  const { error: updateError } = await supabase
    .from("clinics")
    .update({
      message_templates: {
        en: DEFAULT_TEMPLATES.en,
        hi: DEFAULT_TEMPLATES.hi,
        mr: DEFAULT_TEMPLATES.mr,
        default_lang: "en",
      },
    })
    .eq("id", profile.clinic_id);

  if (updateError) return { error: saveFailed(updateError, t) };
  revalidatePath("/settings");
  revalidatePath("/calls");
  return { error: null };
}

