import { getDisabledTreatments } from "@/lib/dental-settings";
import { getClinicSnapshot } from "@/lib/snapshot";
import { getT } from "@/lib/i18n/server";
import { PageHeader, pageBody } from "@/components/ui";
import { NewPatientForm } from "@/components/NewPatientForm";

export default async function NewPatientPage() {
  const [{ clinic }, { t }, disabledTreatments] = await Promise.all([getClinicSnapshot(), getT(), getDisabledTreatments()]);
  return (
    <>
      <PageHeader title={t("patients.new.title")} meta={t("patients.new.meta")} />
      <div className={pageBody}>
        <NewPatientForm disabledTreatments={disabledTreatments} applianceOptions={clinic.applianceOptions} />
      </div>
    </>
  );
}
