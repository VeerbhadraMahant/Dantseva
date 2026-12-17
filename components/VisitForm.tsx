"use client";

import { useEffect, useId, useState, useActionState, useTransition } from "react";
import type { ActionResult } from "@/app/(app)/patients/[id]/actions";
import { saveVisitAction } from "@/components/offlineActions";
import { SubmitButton } from "@/components/SubmitButton";
import { chipClass, inputClass, labelClass } from "@/components/ui";
import { ratingLabel, visitTypeLabel } from "@/components/case/labels";
import type { MessageKey } from "@/lib/i18n/messages";
import { useT } from "@/lib/i18n/provider";
import { nextVisitRequired, phaseAfterVisit, type CasePhase, type VisitType } from "@/lib/ortho";
import { toISODate, todayInClinicTimezone } from "@/lib/today";
import { parseLocalDate } from "@/lib/format";

const initialState: ActionResult = { error: null };
const VISIT_TYPES: VisitType[] = ["consultation", "records", "start", "adjustment", "aligner_check", "emergency", "debond", "retainer_check"];
const DENTAL_VISIT_TYPES: VisitType[] = ["consultation", "start", "procedure", "review", "emergency"];
const DETAIL_HINTS: Record<string, MessageKey> = {
  endodontics: "visits.form.endoHint",
  prosthodontics: "visits.form.prosthoHint",
  periodontics: "visits.form.perioHint",
  oral_surgery: "visits.form.surgeryHint",
  implantology: "visits.form.implantHint",
  pedodontics: "visits.form.pediatricHint",
  conservative: "visits.form.restorationHint",
  cosmetic: "visits.form.restorationHint",
  oral_medicine: "visits.form.diagnosisHint",
  preventive: "visits.form.preventiveHint",
};
const RATINGS = ["good", "fair", "poor"] as const;
const textareaClass =
  "min-h-20 w-full rounded-[20px] border border-[var(--color-border-strong)] bg-[var(--color-background)] px-4 py-2.5 text-[15px]";

const addDays = (iso: string, days: number) => {
  const d = parseLocalDate(iso);
  return toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
};

function defaultType(phase: CasePhase, appliance: string, ortho: boolean): VisitType {
  if (phase === "consultation") return "consultation";
  if (!ortho) return phase === "active" ? "procedure" : "start";
  if (phase === "records") return "records";
  if (phase === "awaiting_start") return "start";
  if (phase === "retention") return "retainer_check";
  return appliance === "clear_aligners" ? "aligner_check" : "adjustment";
}

export interface VisitFormProps {
  patientId: string;
  caseId: string;
  specialty?: string;
  caseLabel?: string;
  phase: CasePhase;
  appliance: string;
  recallWeeks: number;
  /** The clinic's wire list; free text is allowed on top of it. */
  wires?: string[];
  /** Carried forward from the last visit. */
  lastUpperWire?: string | null;
  lastLowerWire?: string | null;
  /** Estimated aligner tray today. */
  trayHint?: number | null;
  /** Text to append to the notes: a new `id` appends once (the split workspace's OCR and document tags). */
  appendNotes?: { id: number; text: string } | null;
  onSaved?: () => void;
}

/** Three-pill toggle; pressing the selected pill clears it. */
function Segmented({ legend, name, value, onChange, options }: {
  legend: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={labelClass}>{legend}</legend>
      <div className="inline-flex w-full rounded-full border border-[var(--color-border-strong)] bg-[var(--color-background)] p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(value === o.value ? "" : o.value)}
            className={`min-h-11 flex-1 rounded-full px-3 text-[13px] transition-colors ${
              value === o.value ? "bg-[var(--color-ds-mist)] font-semibold" : "font-medium [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-surface-1)]"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <input type="hidden" name={name} value={value} />
    </fieldset>
  );
}

export function VisitForm({
  patientId, caseId, specialty = "orthodontics", caseLabel, phase, appliance, recallWeeks, wires = [], lastUpperWire = null, lastLowerWire = null,
  trayHint = null, appendNotes = null, onSaved,
}: VisitFormProps) {
  const t = useT();
  const uid = useId();
  const [state, formAction, isPending] = useActionState(saveVisitAction(patientId, caseId), initialState);
  const [, startSubmit] = useTransition();
  const ortho = specialty === "orthodontics";
  const isAligner = ortho && appliance === "clear_aligners";
  // Archwires and brackets only matter while fixed appliances are being adjusted.
  const fixedWork = ortho && !isAligner && phase !== "retention";

  const initial = () => ({
    type: defaultType(phase, appliance, ortho),
    date: toISODate(todayInClinicTimezone()),
    upper: lastUpperWire ?? "",
    lower: lastLowerWire ?? "",
    elastics: "",
    brackets: "",
    tray: trayHint === null ? "" : String(trayHint),
    given: "",
    hygiene: "",
    compliance: "",
    notes: "",
    /** null until the doctor edits it; until then the prefilled value follows the visit date and type. */
    next: null as string | null,
  });
  const [v, setV] = useState(initial);
  const set = <K extends keyof ReturnType<typeof initial>>(key: K, value: ReturnType<typeof initial>[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  // A new result with no error means the visit was saved (or queued): clear the form so Save cannot create a duplicate.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state.error === null) setV(initial());
  }
  const [seenAppend, setSeenAppend] = useState(appendNotes?.id);
  if (appendNotes && appendNotes.id !== seenAppend) {
    setSeenAppend(appendNotes.id);
    set("notes", v.notes ? `${v.notes}\n${appendNotes.text}` : appendNotes.text);
  }
  useEffect(() => {
    if (state !== initialState && state.error === null) onSaved?.();
  }, [state, onSaved]);

  const required = nextVisitRequired(phaseAfterVisit(phase, v.type));
  const next = v.next ?? (required && v.date ? addDays(v.date, recallWeeks * 7) : "");

  // Submit via onSubmit: React resets uncontrolled fields after an action-prop submit even on error.
  const [localError, setLocalError] = useState<string | null>(null);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // The server enforces this too, but a visit queued offline without it could only be discarded on replay.
    if (required && !next) {
      setLocalError(t("visits.error.nextVisitRequired"));
      (e.currentTarget.elements.namedItem("nextVisitDate") as HTMLInputElement | null)?.focus();
      return;
    }
    setLocalError(null);
    const fd = new FormData(e.currentTarget);
    startSubmit(() => formAction(fd));
  };

  const id = (name: string) => `${uid}-${name}`;
  const wireList = `${uid}-wires`;
  const ratingOptions = RATINGS.map((r) => ({ value: r, label: ratingLabel(r, t) }));

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-2 gap-x-3 gap-y-4" noValidate>
      {caseLabel && <p className="col-span-2 text-[14px] font-semibold text-[var(--color-primary)]">{caseLabel}</p>}
      <fieldset className="col-span-2 min-w-0">
        <legend className={labelClass}>{t("visits.form.type")}</legend>
        <div className="flex flex-wrap gap-2">
          {(ortho ? VISIT_TYPES : DENTAL_VISIT_TYPES).map((type) => (
            <label
              key={type}
              className={`${chipClass(v.type === type)} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-primary)]`}
            >
              <input
                type="radio"
                name="visitType"
                value={type}
                checked={v.type === type}
                onChange={() => set("type", type)}
                className="sr-only"
              />
              {visitTypeLabel(type, t)}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor={id("date")} className={labelClass}>{t("visits.form.visitDate")}</label>
        <input id={id("date")} name="visitDate" type="date" value={v.date} onChange={(e) => set("date", e.target.value)} className={`${inputClass} num`} />
      </div>
      <div>
        <label htmlFor={id("next")} className={labelClass}>
          {required ? t("visits.form.nextVisitRequired") : t("visits.form.nextVisit")}
        </label>
        <input
          id={id("next")}
          name="nextVisitDate"
          type="date"
          value={next}
          min={v.date}
          required={required}
          aria-describedby={required ? id("next-hint") : undefined}
          onChange={(e) => { set("next", e.target.value); setLocalError(null); }}
          className={`${inputClass} num`}
        />
      </div>
      {required && (
        <p id={id("next-hint")} className="col-span-2 -mt-2 text-[12px] text-[var(--color-charcoal)]">
          {t("visits.form.nextVisitHint", { weeks: recallWeeks })}
        </p>
      )}

      {fixedWork && (<>
      <datalist id={wireList}>
        {wires.map((w) => <option key={w} value={w} />)}
      </datalist>
      <div>
        <label htmlFor={id("upper")} className={labelClass}>{t("visits.form.upperWire")}</label>
        <input id={id("upper")} name="upperWire" list={wireList} value={v.upper} onChange={(e) => set("upper", e.target.value)}
          placeholder={t("visits.form.wirePlaceholder")} autoComplete="off" className={`${inputClass} num`} />
      </div>
      <div>
        <label htmlFor={id("lower")} className={labelClass}>{t("visits.form.lowerWire")}</label>
        <input id={id("lower")} name="lowerWire" list={wireList} value={v.lower} onChange={(e) => set("lower", e.target.value)}
          placeholder={t("visits.form.wirePlaceholder")} autoComplete="off" className={`${inputClass} num`} />
      </div>
      </>)}

      {ortho && phase !== "retention" && (<div>
        <label htmlFor={id("elastics")} className={labelClass}>{t("visits.form.elastics")}</label>
        <input id={id("elastics")} name="elastics" value={v.elastics} onChange={(e) => set("elastics", e.target.value)}
          placeholder={t("visits.form.elasticsPlaceholder")} className={inputClass} />
      </div>)}
      {fixedWork && (<div>
        <label htmlFor={id("brackets")} className={labelClass}>{t("visits.form.brackets")}</label>
        <input id={id("brackets")} name="bracketsRebonded" value={v.brackets} onChange={(e) => set("brackets", e.target.value)}
          placeholder={t("visits.form.bracketsPlaceholder")} className={`${inputClass} num`} />
      </div>)}

      {isAligner && (
        <>
          <div>
            <label htmlFor={id("tray")} className={labelClass}>{t("visits.form.trayReached")}</label>
            <input id={id("tray")} name="alignerTray" type="number" min={0} value={v.tray} onChange={(e) => set("tray", e.target.value)} className={`${inputClass} num`} />
          </div>
          <div>
            <label htmlFor={id("given")} className={labelClass}>{t("visits.form.traysGiven")}</label>
            <input id={id("given")} name="traysGivenThrough" type="number" min={0} value={v.given} onChange={(e) => set("given", e.target.value)} className={`${inputClass} num`} />
          </div>
        </>
      )}

      {ortho && (<>
        <div className="col-span-2 sm:col-span-1">
          <Segmented legend={t("visits.form.hygiene")} name="oralHygiene" value={v.hygiene} onChange={(x) => set("hygiene", x)} options={ratingOptions} />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <Segmented legend={t("visits.form.compliance")} name="compliance" value={v.compliance} onChange={(x) => set("compliance", x)} options={ratingOptions} />
        </div>
      </>)}

      <div className="col-span-2">
        <label htmlFor={id("notes")} className={labelClass}>{t(ortho ? "visits.form.notes" : "visits.form.procedureNotes")}</label>
        <textarea id={id("notes")} name="notes" rows={ortho ? 3 : 5} maxLength={4000} value={v.notes} onChange={(e) => set("notes", e.target.value)}
          placeholder={t(DETAIL_HINTS[specialty] ?? "visits.form.notesPlaceholder")} className={textareaClass} />
      </div>

      {(localError ?? state.error) && (
        <p role="alert" className="col-span-2 text-[13px] font-semibold text-[var(--color-overdue)]">{localError ?? state.error}</p>
      )}

      <div className="col-span-2">
        <SubmitButton pending={isPending}>{t("visits.form.save")}</SubmitButton>
      </div>
    </form>
  );
}
