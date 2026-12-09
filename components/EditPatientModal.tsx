"use client";

import dynamic from "next/dynamic";
import { NotePencil } from "@phosphor-icons/react";
import { buttonSecondary } from "@/components/ui";
import { LazyModalButton } from "@/components/LazyModalButton";
import { useT } from "@/lib/i18n/provider";

// Modal body is loaded on demand (first open / hover / focus) to keep it out of the page's initial JS.
const loadModal = () => import("@/components/EditPatientModalBody");
const EditPatientModal = dynamic(() => loadModal().then((m) => m.EditPatientModal), { ssr: false });

export function EditPatientButton({ patient }: { patient: EditPatientData }) {
  const t = useT();
  return (
    <LazyModalButton
      preload={loadModal}
      Modal={EditPatientModal}
      modalProps={{ patient }}
      icon={<NotePencil size={15} weight="bold" className="text-[var(--color-primary)]" aria-hidden />}
      label={t("patients.edit.button")}
      title={t("patients.edit.buttonTitle")}
      className={`${buttonSecondary} gap-1.5`}
    />
  );
}
/** Patient fields the edit form shows; names match PatientInput. */
export interface EditPatientData {
  id: string;
  name: string;
  clinicPatientNo?: string | null;
  dateOfBirth?: string | null;
  sex?: string | null;
  phone?: string | null;
  guardianName?: string | null;
  guardianRelation?: string | null;
  guardianPhone?: string | null;
  referredBy?: string | null;
  /** Row version when the modal was loaded; the save is rejected if the patient changed since. */
  updatedAt?: string;
}
