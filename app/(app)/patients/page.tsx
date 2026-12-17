import Link from "next/link";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { getClinicSnapshot } from "@/lib/snapshot";
import { getT } from "@/lib/i18n/server";
import { PageHeader, buttonPrimary, pageBody } from "@/components/ui";
import { PatientTable, type PatientFilter } from "@/components/PatientTable";
import { buildDirectory } from "./view-model";
import { ScanQRCardButton } from "@/components/QRScannerModal";

const FILTER_IDS: PatientFilter[] = ["all", "due", "overdue", "at_risk", "lost", "active", "retention", "waiting", "closed"];

export default async function PatientsPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const [{ f }, snapshot, { t, locale }] = await Promise.all([searchParams, getClinicSnapshot(), getT()]);
  const initialFilter = FILTER_IDS.includes(f as PatientFilter) ? (f as PatientFilter) : "all";
  const list = buildDirectory(snapshot, locale);

  return (
    <>
      <PageHeader
        title={t("patients.title")}
        meta={t("patients.meta", { count: list.length })}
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
