"use client";

import { useId, useState } from "react";
import { Tooth } from "@phosphor-icons/react";
import { CATALOG, specialtyLabel, treatmentLabel } from "@/lib/dental";
import { useT } from "@/lib/i18n/provider";
import { inputClass, labelClass } from "./ui";

interface DentalFieldsProps {
  specialty: string;
  onSpecialtyChange: (specialty: string) => void;
  disabledTreatments?: string[];
  treatment?: string;
  teeth?: number[];
  editing?: boolean;
}

function ToothChart({ teeth }: { teeth: number[] }) {
  const t = useT();
  const [selected, setSelected] = useState(teeth);
  const [primary, setPrimary] = useState(teeth.length > 0 && teeth.every((n) => n > 50));
  const count = primary ? 5 : 8;
  const toggle = (n: number) => setSelected((current) =>
    current.includes(n) ? current.filter((x) => x !== n) : [...current, n].sort((a, b) => a - b)
  );

  return (
    <fieldset className="col-span-full min-w-0 rounded-2xl border border-[var(--color-border)] p-3 sm:p-4">
      <legend className="px-1 text-sm font-semibold">{t("dental.teeth")}</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-full bg-[var(--color-surface-1)] p-1">
          {[false, true].map((value) => (
            <button key={String(value)} type="button" aria-pressed={primary === value} onClick={() => setPrimary(value)}
              className={`min-h-11 rounded-full px-3 text-xs font-semibold ${primary === value ? "bg-[var(--color-ds-mist)] text-[var(--color-ds-ocean)]" : ""}`}>
              {t(value ? "dental.primary" : "dental.permanent")}
            </button>
          ))}
        </div>
        <button type="button" disabled={!selected.length} onClick={() => setSelected([])}
          className="min-h-11 px-2 text-xs font-semibold text-[var(--color-primary)] disabled:text-[var(--color-charcoal)] disabled:opacity-60">{t("dental.clear")}</button>
      </div>
      <p aria-live="polite" className="mt-2 text-sm text-[var(--color-charcoal)]">
        {selected.length ? t("dental.selected", { teeth: selected.join(", ") }) : t("dental.optional")}
      </p>
      {selected.map((n) => <input key={n} type="hidden" name="teeth" value={n} />)}
      <div className="@container mt-3">
        <div className="grid grid-cols-1 gap-x-3 gap-y-2 @min-[34rem]:grid-cols-2">
          {[1, 2, 4, 3].map((quadrant) => {
            const right = quadrant === 1 || quadrant === 4;
            const upper = quadrant <= 2;
            return (
              <div key={quadrant} className={upper ? "border-b border-[var(--color-border)] pb-2" : ""}>
                <div className={`mb-1 text-xs text-[var(--color-charcoal)] ${right ? "" : "text-right"}`}>
                  {t(right ? "dental.right" : "dental.left")} · {t(upper ? "dental.upper" : "dental.lower")}
                </div>
                <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
                  {Array.from({ length: count }, (_, i) => {
                    const n = (quadrant + (primary ? 4 : 0)) * 10 + (right ? count - i : i + 1);
                    const active = selected.includes(n);
                    return (
                      <button key={n} type="button" onClick={() => toggle(n)} aria-pressed={active}
                        aria-label={t("dental.tooth", { number: n })}
                        className={`flex min-h-12 items-center justify-center gap-1 rounded-lg border text-xs font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 ${upper ? "flex-col" : "flex-col-reverse"} ${active ? "border-[var(--color-primary)] bg-[var(--color-ds-mist)] text-[var(--color-ds-ocean)]" : "border-transparent hover:bg-[var(--color-surface-1)]"}`}>
                        <Tooth size={20} aria-hidden weight={active ? "fill" : "regular"} className={upper ? "rotate-180" : ""} />
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}

export function DentalFields({ specialty, onSpecialtyChange, disabledTreatments = [], treatment, teeth = [], editing }: DentalFieldsProps) {
  const t = useT();
  const uid = useId();
  const available = (id: string) => !disabledTreatments.includes(id) || (editing && id === treatment);
  const specialties = Object.keys(CATALOG).filter((s) => CATALOG[s].some(available));
  const options = CATALOG[specialty].filter(available);

  return (
    <>
      <div className="col-span-full grid min-w-0 gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor={uid + "-specialty"} className={labelClass}>{t("dental.specialty")}</label>
          <select id={uid + "-specialty"} className={inputClass} name="specialty" value={specialty}
            disabled={editing} onChange={(e) => onSpecialtyChange(e.target.value)}>
            {specialties.map((s) => <option key={s} value={s}>{specialtyLabel(s, t)}</option>)}
          </select>
        </div>
        <div className="min-w-0">
          <label htmlFor={uid + "-treatment"} className={labelClass}>{t("dental.treatment")}</label>
          <select key={specialty} id={uid + "-treatment"} className={inputClass} name="treatment"
            disabled={editing} defaultValue={treatment ?? options[0]}>
            {options.map((id) => <option key={id} value={id}>{treatmentLabel(id, t)}</option>)}
          </select>
        </div>
        {editing && <>
          <input type="hidden" name="specialty" value={specialty} />
          <input type="hidden" name="treatment" value={treatment ?? "orthodontic_care"} />
        </>}
      </div>
      <ToothChart teeth={teeth} />
    </>
  );
}
