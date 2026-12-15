import { cookies } from "next/headers";
import { isDemoActive } from "./auth";
import { getDemoDisabledTreatments } from "./demo-data";
import { createClient } from "./supabase/server";

export async function getDisabledTreatments(): Promise<string[]> {
  if (isDemoActive(await cookies())) return getDemoDisabledTreatments();
  const supabase = await createClient();
  const { data, error } = await supabase.from("clinics").select("disabled_treatments").single();
  if (error) throw error;
  return data.disabled_treatments;
}
