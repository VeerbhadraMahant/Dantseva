import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { OnePagePatientReport } from "@/components/OnePagePatientReport";
import { getT } from "@/lib/i18n/server";
import { CLINICAL_UNAVAILABLE } from "@/lib/clinicalRead";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, isDemoActive } from "@/lib/auth";
import { todayInClinicTimezone } from "@/lib/today";
import { loadCaseData } from "../data";

export default async function PatientReportPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ case?: string | string[] }>;
}) {
  const { id } = await params;
  const cookieStore = await cookies();
  const isDemo = isDemoActive(cookieStore);
  const [me, supabase, { t, locale }, query] = await Promise.all([getCurrentUser(), isDemo ? null : createClient(), getT(), searchParams]);

  const data = await loadCaseData(id, supabase);
  if (data === null) notFound();
  if (data === "unavailable") throw new Error(CLINICAL_UNAVAILABLE);
  const { patient, cases } = data;
  const selectedId = cases.find(({ record }) => record.id === query?.case)?.record.id;

  return (
    <OnePagePatientReport
      patient={patient}
      cases={cases}
      selectedId={selectedId}
      clinicName={me.clinicName}
      today={todayInClinicTimezone()}
      isDemo={isDemo}
      t={t}
      locale={locale}
    />
  );
}
