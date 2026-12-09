"use client";

import { useState } from "react";
import { CaretDown } from "@phosphor-icons/react";
import { ageOn, isMinor, type PatientInput } from "@/lib/ortho";
import { todayInClinicTimezone } from "@/lib/today";
import { inputClass, labelClass } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/messages";

export type PatientDefaults = Partial<Record<keyof PatientInput, string | null>>;

const SEXES = ["female", "male", "other"] as const;

export function Field({ id, label, error, className = "", children }: {
  id: string;
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>{label}</label>
      {children}
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-[13px] text-[var(--color-overdue)]">{error}</p>}
    </div>
  );
}

/** Three-pill single choice; radios stay native so keyboard and form data work as usual. */
export function Segmented({ name, legend, options, defaultValue }: {
  name: string;
  legend: string;
  options: { value: string; label: string }[];
  defaultValue?: string | null;
}) {
  return (
    <fieldset>
      <legend className={labelClass}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="relative">
            <input type="radio" name={name} value={o.value} defaultChecked={defaultValue === o.value} className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            <span className="inline-flex min-h-11 items-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-background)] px-4 text-[14px] font-medium peer-checked:border-[var(--color-ds-mist)] peer-checked:bg-[var(--color-ds-mist)] peer-checked:font-semibold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-ds-ocean)]">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Patient and guardian inputs shared by registration and edit. Field names are PatientInput's keys. */
export function PatientFields({ defaults = {}, errors = {}, autoFocus = false }: {
  defaults?: PatientDefaults;
  errors?: Record<string, string>;
  autoFocus?: boolean;
}) {
  const t = useT();
  const [dob, setDob] = useState(defaults.dateOfBirth ?? "");
  const today = todayInClinicTimezone();
  const age = ageOn(dob || null, today);
  const minor = isMinor(dob || null, today);
  const guardianFilled = Boolean(defaults.guardianName || defaults.guardianPhone || defaults.guardianRelation);
  const e = (k: string) => errors[k];
  const aria = (k: string) => (e(k) ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  return (
    <>
      <fieldset className="space-y-4">
        <legend className="mb-3 text-[16px] font-semibold">{t("patients.field.sectionPatient")}</legend>
        <div className="grid gap-4 sm:grid-cols-6">
          <Field id="name" label={t("patients.field.name")} error={e("name")} className="sm:col-span-4">
            <input id="name" name="name" type="text" required autoFocus={autoFocus} defaultValue={defaults.name ?? ""} className={inputClass} {...aria("name")} />
          </Field>
          <Field id="clinicPatientNo" label={t("patients.field.cardNo")} className="sm:col-span-2">
            <input id="clinicPatientNo" name="clinicPatientNo" type="text" defaultValue={defaults.clinicPatientNo ?? ""} className={`${inputClass} num`} />
          </Field>
          <Field id="dateOfBirth" label={t("patients.field.dateOfBirth")} error={e("dateOfBirth")} className="sm:col-span-3">
            <div className="flex items-center gap-3">
              <input
                id="dateOfBirth"
                name="dateOfBirth"
                type="date"
                value={dob}
                onChange={(ev) => setDob(ev.target.value)}
                className={`${inputClass} num`}
                {...aria("dateOfBirth")}
              />
              {age !== null && age >= 0 && <span className="num shrink-0 text-[14px] text-[var(--color-charcoal)]">{t("patients.field.age", { count: age })}</span>}
            </div>
          </Field>
          <div className="sm:col-span-3">
            <Segmented
              name="sex"
              legend={t("patients.field.sex")}
              defaultValue={defaults.sex}
              options={SEXES.map((s) => ({ value: s, label: t(`patients.field.sex.${s}` as MessageKey) }))}
            />
          </div>
          <Field id="phone" label={t("patients.field.phone")} className="sm:col-span-3">
            <input id="phone" name="phone" type="tel" inputMode="numeric" defaultValue={defaults.phone ?? ""} placeholder={t("patients.field.phonePlaceholder")} className={`${inputClass} num`} />
          </Field>
          <Field id="referredBy" label={t("patients.field.referredBy")} className="sm:col-span-3">
            <input id="referredBy" name="referredBy" type="text" defaultValue={defaults.referredBy ?? ""} className={inputClass} />
          </Field>
        </div>
      </fieldset>

      {/* A minor opens the group; an adult keeps it collapsed unless guardian data exists. Inputs stay in the DOM when collapsed. */}
      <details open={minor || guardianFilled} className="group">
        <summary className="flex min-h-11 cursor-pointer list-none flex-col gap-0.5 text-[16px] font-semibold sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <span className="flex items-center gap-2">{t("patients.field.sectionGuardian")}<CaretDown size={14} weight="bold" aria-hidden className="transition-transform group-open:rotate-180" /></span>
          <span className="text-[13px] font-medium text-[var(--color-charcoal)]">
            {minor ? t("patients.field.guardianRequired") : t("patients.field.guardianOptional")}
          </span>
        </summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-6">
          <Field id="guardianName" label={t("patients.field.guardianName")} error={e("guardianName")} className="sm:col-span-3">
            <input id="guardianName" name="guardianName" type="text" defaultValue={defaults.guardianName ?? ""} className={inputClass} {...aria("guardianName")} />
          </Field>
          <Field id="guardianRelation" label={t("patients.field.guardianRelation")} className="sm:col-span-3">
            <input id="guardianRelation" name="guardianRelation" type="text" defaultValue={defaults.guardianRelation ?? ""} placeholder={t("patients.field.guardianRelationPlaceholder")} className={inputClass} />
          </Field>
          <Field id="guardianPhone" label={t("patients.field.guardianPhone")} error={e("guardianPhone")} className="sm:col-span-3">
            <input id="guardianPhone" name="guardianPhone" type="tel" inputMode="numeric" defaultValue={defaults.guardianPhone ?? ""} placeholder={t("patients.field.phonePlaceholder")} className={`${inputClass} num`} {...aria("guardianPhone")} />
          </Field>
        </div>
      </details>
    </>
  );
}
