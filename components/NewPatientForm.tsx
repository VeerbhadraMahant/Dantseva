"use client";

import { startTransition, useActionState, useState } from "react";
import { createPatient, type CreatePatientResult } from "@/app/(app)/patients/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { PatientFields, Field } from "@/components/PatientFields";
import { card, inputClass } from "@/components/ui";
import { defaultRecallWeeks, KNOWN_APPLIANCES } from "@/lib/ortho";
import { useT } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/messages";

const PHASES = ["consultation", "records", "awaiting_start", "active"] as const;
const initialState: CreatePatientResult = { error: null };

export function NewPatientForm({ applianceOptions }: { applianceOptions: string[] }) {
  const t = useT();
  const [state, formAction, pending] = useActionState(createPatient, initialState);
  const [appliance, setAppliance] = useState(applianceOptions[0] ?? "");
  const [recall, setRecall] = useState(String(defaultRecallWeeks(applianceOptions[0] ?? "")));
  const errors = state.fieldErrors ?? {};
  const label = (code: string) => ((KNOWN_APPLIANCES as readonly string[]).includes(code) ? t(`patients.appliance.${code}` as MessageKey) : code);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="max-w-3xl space-y-5"
      noValidate
    >
      <div className={`${card} space-y-6 p-5 md:p-6`}>
        <PatientFields errors={errors} autoFocus />
      </div>

      <fieldset className={`${card} p-5 md:p-6`}>
        <legend className="sr-only">{t("patients.new.sectionCase")}</legend>
        <p className="mb-4 text-[16px] font-semibold">{t("patients.new.sectionCase")}</p>
        <div className="grid gap-4 sm:grid-cols-6">
          <Field id="phase" label={t("patients.new.phase")} error={errors.phase} className="sm:col-span-3">
            <select id="phase" name="phase" defaultValue="consultation" className={inputClass}>
              {PHASES.map((p) => <option key={p} value={p}>{t(`patients.phase.${p}` as MessageKey)}</option>)}
            </select>
          </Field>
          <Field id="applianceType" label={t("patients.new.appliance")} error={errors.applianceType} className="sm:col-span-3">
            <select
              id="applianceType"
              name="applianceType"
              value={appliance}
              onChange={(e) => {
                setAppliance(e.target.value);
                setRecall(String(defaultRecallWeeks(e.target.value)));
              }}
              className={inputClass}
            >
              {applianceOptions.map((a) => <option key={a} value={a}>{label(a)}</option>)}
            </select>
          </Field>
          <Field id="consultationDate" label={t("patients.new.consultationDate")} error={errors.consultationDate} className="sm:col-span-2">
            <input id="consultationDate" name="consultationDate" type="date" className={`${inputClass} num`} />
          </Field>
          <Field id="startDate" label={t("patients.new.startDate")} error={errors.startDate} className="sm:col-span-2">
            <input id="startDate" name="startDate" type="date" className={`${inputClass} num`} />
          </Field>
          <Field id="recallWeeks" label={t("patients.new.recallWeeks")} error={errors.recallWeeks} className="sm:col-span-2">
            <input id="recallWeeks" name="recallWeeks" type="number" min={1} max={26} value={recall} onChange={(e) => setRecall(e.target.value)} className={`${inputClass} num`} />
          </Field>
          {appliance === "clear_aligners" && (
            <>
              <Field id="alignerBrand" label={t("patients.new.alignerBrand")} error={errors.alignerBrand} className="sm:col-span-2">
                <input id="alignerBrand" name="alignerBrand" type="text" className={inputClass} />
              </Field>
              <Field id="alignerTotalTrays" label={t("patients.new.alignerTotalTrays")} error={errors.alignerTotalTrays} className="sm:col-span-2">
                <input id="alignerTotalTrays" name="alignerTotalTrays" type="number" min={1} max={200} className={`${inputClass} num`} />
              </Field>
              <Field id="trayChangeDays" label={t("patients.new.trayChangeDays")} error={errors.trayChangeDays} className="sm:col-span-2">
                <input id="trayChangeDays" name="trayChangeDays" type="number" min={1} max={60} defaultValue={14} className={`${inputClass} num`} />
              </Field>
            </>
          )}
        </div>
      </fieldset>

      {state.error && (
        <p role="alert" className="rounded-[var(--radius-cards)] bg-[var(--color-overdue-surface)] px-4 py-3 text-[14px] text-[var(--color-overdue)]">
          {state.error}
        </p>
      )}

      <div className="max-w-xs">
        <SubmitButton pending={pending}>{t("patients.new.submit")}</SubmitButton>
      </div>
    </form>
  );
}
