import { getClinicSnapshot } from "@/lib/snapshot";
import { getT } from "@/lib/i18n/server";
import { PageHeader, pageBody } from "@/components/ui";
import { NewPatientForm } from "@/components/NewPatientForm";

export default async function NewPatientPage() {
  const [{ clinic }, { t }] = await Promise.all([getClinicSnapshot(), getT()]);
  return (
    <>
      <PageHeader title={t("patients.new.title")} meta={t("patients.new.meta")} />
      <div className={pageBody}>
        <NewPatientForm applianceOptions={clinic.applianceOptions} />
      </div>
    </>
  );
}
