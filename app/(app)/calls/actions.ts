"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, isDemoActive } from "@/lib/auth";
import { logDemoBatchContacts, logDemoContact } from "@/lib/demo-data";
import { isDuplicateRequest } from "@/lib/idempotency";
import { genericError, isUuid } from "@/lib/actionBoundary";
import { getT } from "@/lib/i18n/server";
import type { ContactOutcome } from "@/lib/supabase/enums";
import type { ActionResult } from "@/app/(app)/patients/[id]/actions";

export interface BatchContactResult {
  error: string | null;
  loggedCount: number;
  skippedCount: number;
}

/** Every page that renders contact-log derived data for a patient. */
function revalidateContactViews(patientId: string) {
  revalidatePath("/(app)", "layout");
  revalidatePath("/calls");
  revalidatePath("/today");
  revalidatePath("/patients");
  revalidatePath(`/patients/${patientId}`);
}

const contactSchema = z.object({
  channel: z.enum(["call", "whatsapp"]),
  outcome: z.enum(["reached", "no_answer", "wrong_number", "will_visit", "refused"]),
  reason: z.string().max(500).optional(),
  // Idempotency key from the offline queue / client (optional, backwards compatible).
  clientRequestId: z.uuid().optional().or(z.literal("")),
});

export async function logContact(patientId: string, _prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { t } = await getT();
  const raw = Object.fromEntries(formData.entries());
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: t("calls.error.invalid") };
  }
  const clientRequestId = parsed.data.clientRequestId || undefined;

  const cookieStore = await cookies();
  const isDemo = isDemoActive(cookieStore);
  if (isDemo) {
    logDemoContact(patientId, parsed.data.channel, parsed.data.outcome, parsed.data.reason, clientRequestId);
    revalidateContactViews(patientId);
    return { error: null };
  }

  if (!isUuid(patientId)) return { error: t("calls.error.invalid") };
  try {
    const [supabase, me] = await Promise.all([createClient(), getCurrentUser()]);

    const { error } = await supabase.from("contact_log").insert({
      patient_id: patientId,
      clinic_id: me.clinicId,
      channel: parsed.data.channel,
      outcome: parsed.data.outcome,
      reason: parsed.data.reason || null,
      created_by: me.userId,
      ...(clientRequestId ? { client_request_id: clientRequestId } : {}),
    });

    // Unique violation on our idempotency key = already applied (lost response).
    if (error && !isDuplicateRequest(error, clientRequestId)) return { error: genericError("contact log", error, t) };

    revalidateContactViews(patientId);
    return { error: null };
  } catch (err: unknown) {
    return { error: genericError("contact log", err, t) };
  }
}

export async function quickLogContact(
  patientId: string,
  channel: "call" | "whatsapp",
  outcome: "reached" | "no_answer" | "wrong_number" | "will_visit" | "refused",
  notes?: string,
  clientRequestId?: string
): Promise<ActionResult> {
  const { t } = await getT();
  if (clientRequestId !== undefined && !z.uuid().safeParse(clientRequestId).success) {
    return { error: t("calls.error.invalidRequest") };
  }
  const input = contactSchema.pick({ channel: true, outcome: true }).extend({ notes: z.string().max(500).optional() })
    .safeParse({ channel, outcome, notes });
  if (!input.success) return { error: t("calls.error.invalid") };
  const cookieStore = await cookies();
  const isDemo = isDemoActive(cookieStore);
  if (isDemo) {
    logDemoContact(patientId, channel, outcome, notes, clientRequestId);
    revalidateContactViews(patientId);
    return { error: null };
  }

  if (!isUuid(patientId)) return { error: t("calls.error.invalid") };
  try {
    const [supabase, me] = await Promise.all([createClient(), getCurrentUser()]);

    const { error } = await supabase.from("contact_log").insert({
      patient_id: patientId,
      clinic_id: me.clinicId,
      channel,
      outcome,
      notes: notes || null,
      created_by: me.userId,
      ...(clientRequestId ? { client_request_id: clientRequestId } : {}),
    });

    if (error && !isDuplicateRequest(error, clientRequestId)) return { error: genericError("contact log", error, t) };

    revalidateContactViews(patientId);
    return { error: null };
  } catch (err: unknown) {
    return { error: genericError("contact log", err, t) };
  }
}

const batchContactSchema = (msg: { none: string; tooMany: string; outcome: string }) => z.object({
  patientIds: z
    .array(z.string().min(1))
    .min(1, msg.none)
    .max(100, msg.tooMany),
  outcome: z.enum(["reached", "no_answer", "wrong_number", "will_visit", "refused", "automated_reminder"], {
    message: msg.outcome,
  }),
  channel: z.enum(["call", "whatsapp"]).default("call"),
  notes: z.string().max(500).optional(),
});

export async function logBatchContacts(
  patientIds: string[],
  outcome: ContactOutcome,
  notes?: string,
  channel: "call" | "whatsapp" = "call"
): Promise<BatchContactResult> {
  const { t } = await getT();
  const parsed = batchContactSchema({
    none: t("calls.error.noPatients"),
    tooMany: t("calls.error.tooMany"),
    outcome: t("calls.error.badOutcome"),
  }).safeParse({ patientIds, outcome, notes, channel });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message || t("calls.error.batchInvalid"),
      loggedCount: 0,
      skippedCount: 0,
    };
  }

  const valid = parsed.data;
  const [cookieStore, me] = await Promise.all([cookies(), getCurrentUser()]);
  const isDemo = isDemoActive(cookieStore);

  if (isDemo) {
    const demoRes = logDemoBatchContacts(valid.patientIds, valid.outcome, valid.notes, valid.channel);
    revalidatePath("/(app)", "layout");
    revalidatePath("/calls");
    revalidatePath("/today");
    revalidatePath("/patients");
    return demoRes;
  }

  if (!valid.patientIds.every(isUuid)) return { error: t("calls.error.batchInvalid"), loggedCount: 0, skippedCount: 0 };
  try {
    const supabase = await createClient();

    // Query patient records to verify clinic match and skip patients who are no longer active
    const { data: patients, error: fetchErr } = await supabase
      .from("patients")
      .select("id, status")
      .in("id", valid.patientIds);

    if (fetchErr) {
      return { error: genericError("logBatchContacts", fetchErr, t), loggedCount: 0, skippedCount: 0 };
    }

    const patientMap = new Map((patients ?? []).map((p) => [p.id, p]));
    const toInsert: {
      patient_id: string;
      clinic_id: string;
      channel: string;
      outcome: string;
      notes: string | null;
      created_by: string;
    }[] = [];

    let skippedCount = 0;

    for (const pid of valid.patientIds) {
      const p = patientMap.get(pid);
      if (!p || p.status !== "active") {
        skippedCount++;
        continue;
      }

      toInsert.push({
        patient_id: pid,
        clinic_id: me.clinicId,
        channel: valid.channel,
        outcome: valid.outcome,
        notes: valid.notes || null,
        created_by: me.userId,
      });
    }

    if (toInsert.length > 0) {
      const { error: insertErr } = await supabase.from("contact_log").insert(toInsert);
      if (insertErr) {
        return { error: genericError("logBatchContacts insert", insertErr, t), loggedCount: 0, skippedCount };
      }
    }

    revalidatePath("/(app)", "layout");
    revalidatePath("/calls");
    revalidatePath("/today");
    revalidatePath("/patients");
    return { error: null, loggedCount: toInsert.length, skippedCount };
  } catch (err: unknown) {
    return {
      error: genericError("logBatchContacts", err, t),
      loggedCount: 0,
      skippedCount: 0,
    };
  }
}
