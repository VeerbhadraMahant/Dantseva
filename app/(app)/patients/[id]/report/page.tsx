import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ClinicalUnavailable } from "@/components/ClinicalUnavailable";
import { OnePagePatientReport } from "@/components/OnePagePatientReport";
import { monthsBetween } from "@/components/case/labels";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, isDemoActive } from "@/lib/auth";
import { ageOn, contactPhone } from "@/lib/ortho";
import { todayInClinicTimezone } from "@/lib/today";
import { loadCaseData } from "../data";

export default async function PatientReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookieStore = await cookies();
  const isDemo = isDemoActive(cookieStore);
  const [me, supabase] = await Promise.all([getCurrentUser(), isDemo ? null : createClient()]);

  const data = await loadCaseData(id, supabase);
  if (data === null) notFound();
  if (data === "unavailable") return <ClinicalUnavailable href={`/patients/${id}/report`} />;
  const { patient, cases, openCase, careEvents, visits, risk } = data;

  const today = todayInClinicTimezone();
  const c = openCase ?? cases[0] ?? null;
  const caseVisits = c ? visits.filter((v) => v.case_id === c.id) : [];
  const caseEvents = c ? careEvents.filter((e) => e.case_id === c.id) : [];

  return (
    <OnePagePatientReport
      patient={{
        id: patient.id,
        clinicPatientNo: patient.clinic_patient_no,
        name: patient.name,
        age: ageOn(patient.date_of_birth, today),
        contact: contactPhone({ phone: patient.phone, guardianPhone: patient.guardian_phone, dateOfBirth: patient.date_of_birth }, today),
        guardianName: patient.guardian_name,
        risk: risk.risk,
        status: patient.status,
        clinicName: me.clinicName,
      }}
      caseInfo={c ? {
        phase: c.phase,
        appliance: c.appliance_type,
        startDate: c.start_date,
        monthsInTreatment: c.start_date ? monthsBetween(c.start_date, today) : null,
        recallWeeks: c.recall_weeks,
        debondDate: c.debond_date,
        retainerUpper: c.retainer_upper,
        retainerLower: c.retainer_lower,
        angleClass: c.angle_class,
        problems: c.problems,
        planNotes: c.plan_notes,
      } : null}
      nextVisitDate={risk.next_visit_date}
      isDemo={isDemo}
      visits={caseVisits.map((v) => ({
        visitDate: v.visit_date,
        visitType: v.visit_type,
        upperWire: v.upper_wire,
        lowerWire: v.lower_wire,
        alignerTray: v.aligner_tray,
        notes: v.notes,
      }))}
      careEvents={caseEvents.map((e) => ({
        name: e.name,
        status: e.status,
        skippedReason: e.skipped_reason,
        dueFrom: e.due_from,
        dueTo: e.due_to,
      }))}
    />
  );
}
