"use client";

import type { EditPatientData } from "@/components/EditPatientModal";
import { useEffect, useRef, useActionState, useTransition } from "react";
import { X } from "@phosphor-icons/react";
import { buttonSecondary } from "@/components/ui";
import { updatePatient, type ActionResult } from "@/app/(app)/patients/[id]/actions";
import { useT } from "@/lib/i18n/provider";
import { SubmitButton } from "@/components/SubmitButton";
import { withSuccessToast } from "@/components/Toaster";
import { PatientDetailDialog } from "@/components/PatientDetailDialog";
import { PatientFields } from "@/components/PatientFields";

const initialState: ActionResult = { error: null };

export function EditPatientModal({ patient, onClose }: { patient: EditPatientData; onClose: () => void }) {
  const t = useT();
  const [state, formAction, isPending] = useActionState(withSuccessToast(updatePatient.bind(null, patient.id), t("patients.edit.toast")), initialState);
  const prevPendingRef = useRef(false);
  const [, startSubmit] = useTransition();
  // Submit via onSubmit: React resets uncontrolled fields after an action-prop submit even on error, wiping edits.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startSubmit(() => formAction(fd));
  };

  // Close only after a real submission completes successfully.
  useEffect(() => {
    if (prevPendingRef.current && !isPending && state.error === null) onClose();
    prevPendingRef.current = isPending;
  }, [isPending, state.error, onClose]);

  return (
    <PatientDetailDialog label={t("patients.edit.dialogLabel")} onClose={onClose}>
      <div className="ds-pop relative flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-[var(--radius-cards)] border border-[var(--color-border)] bg-[var(--color-background)]">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--color-border)] px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--color-foreground)]">{t("patients.edit.title")}</h2>
            <p className="text-[13px] text-[var(--color-charcoal)]">{t("patients.edit.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("patients.edit.close")}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--color-charcoal)] hover:bg-[var(--color-surface-2)]"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} noValidate className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-5 sm:px-6">
          {/* defaultValue: the version the form was opened with, so a re-render cannot refresh it under stale fields. */}
          <input type="hidden" name="expectedUpdatedAt" defaultValue={patient.updatedAt ?? ""} />
          {state.error && (
            <p role="alert" className="rounded-[var(--radius-cards)] bg-[var(--color-overdue-surface)] px-4 py-3 text-[14px] text-[var(--color-overdue)]">
              {state.error}
            </p>
          )}
          <PatientFields defaults={patient} />
          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--color-border)] pt-4">
            <button type="button" onClick={onClose} className={buttonSecondary}>
              {t("patients.edit.cancel")}
            </button>
            <div className="w-44">
              <SubmitButton pending={isPending}>{t("patients.edit.save")}</SubmitButton>
            </div>
          </div>
        </form>
      </div>
    </PatientDetailDialog>
  );
}
