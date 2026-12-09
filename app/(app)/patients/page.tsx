import Link from "next/link";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { daysOverdue, getClinicSnapshot } from "@/lib/snapshot";
import { ageOn, waitingToStart } from "@/lib/ortho";
import { getT } from "@/lib/i18n/server";
import { parseLocalDate, relativeDays } from "@/lib/format";
import { PageHeader, buttonPrimary, pageBody } from "@/components/ui";
import { PatientTable, type PatientFilter, type PatientListRow } from "@/components/PatientTable";
import { ScanQRCardButton } from "@/components/QRScannerModal";

const FILTER_IDS: PatientFilter[] = ["all", "due", "overdue", "at_risk", "lost", "active", "retention", "waiting", "closed"];

export default async function PatientsPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const [{ f }, { rows, today: todayIso, clinic }, { t, locale }] = await Promise.all([searchParams, getClinicSnapshot(), getT()]);
  const initialFilter = FILTER_IDS.includes(f as PatientFilter) ? (f as PatientFilter) : "all";
  const today = parseLocalDate(todayIso);

  const list: PatientListRow[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    clinicNo: r.clinicPatientNo,
    age: ageOn(r.dateOfBirth, today),
    contact: r.contactPhone,
    phase: r.openCase?.phase ?? null,
    appliance: r.openCase?.applianceType ?? null,
    nextVisit: r.nextVisitDate,
    nextVisitLabel: r.nextVisitDate ? relativeDays(r.nextVisitDate, today, locale) : "—",
    risk: r.risk,
    overdueCount: r.openEvents.filter((e) => e.status === "overdue").length,
    isOverdue: daysOverdue(r, today) !== null,
    isDue: r.nextVisitDate === todayIso || r.openEvents.some((e) => e.status === "due"),
    isWaiting: r.openCase !== null && waitingToStart(r.openCase, today, clinic.waitingStartDays),
    createdAt: r.openCase?.createdAt ?? null,
    isNew: r.openCase?.createdAt === todayIso,
  }));

  return (
    <>
      <PageHeader
        title={t("patients.title")}
        meta={t("patients.meta", { count: rows.length })}
        actions={
          <div className="flex items-center gap-2">
            <ScanQRCardButton />
            <Link href="/patients/new" className={buttonPrimary}>
              <Plus size={15} weight="bold" aria-hidden /> {t("patients.newPatient")}
            </Link>
          </div>
        }
      />
      <div className={pageBody}>
        <PatientTable key={initialFilter} rows={list} initialFilter={initialFilter} />
      </div>
    </>
  );
}
