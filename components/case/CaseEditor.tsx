"use client";

import { useActionState, useState, useTransition } from "react";
import { openCase, saveCase, type ActionResult } from "@/app/(app)/patients/[id]/actions";
import type { CaseRecord } from "@/app/(app)/patients/[id]/data";
import { SubmitButton } from "@/components/SubmitButton";
import { withSuccessToast } from "@/components/Toaster";
import { buttonPrimary, buttonSecondary, chipClass, inputClass, labelClass } from "@/components/ui";
import { PROBLEM_CODES, RETAINER_CODES, angleLabel, applianceLabel, phaseLabel, problemLabel, retainerLabel } from "@/components/case/labels";
import { useT } from "@/lib/i18n/provider";
import { defaultRecallWeeks, type CasePhase } from "@/lib/ortho";
import { todayInClinicTimezone, toISODate } from "@/lib/today";

const PHASES: CasePhase[] = ["consultation", "records", "awaiting_start", "active", "retention", "completed", "discontinued"];
const ANGLES = ["I", "II_1", "II_2", "III"];
const initialState: ActionResult = { error: null };
const textareaClass =
  "min-h-20 w-full rounded-[20px] border border-[var(--color-border-strong)] bg-[var(--color-background)] px-4 py-2.5 text-[15px]";

type Props =
  | { mode: "edit"; patientId: string; applianceOptions: string[]; value: CaseRecord }
  | { mode: "open"; patientId: string; applianceOptions: string[] };

/** Edit the open case, or open a new one when none is open. The page keys it by `updated_at`, so it closes after a save. */
export function CaseEditor(props: Props) {
  const t = useT();
  const c = props.mode === "edit" ? props.value : null;
  const [phase, setPhase] = useState<string>(c?.phase ?? "consultation");
  const [appliance, setAppliance] = useState(c?.appliance_type ?? props.applianceOptions[0] ?? "metal_braces");
  const [debond, setDebond] = useState(c?.debond_date ?? "");
  const [recall, setRecall] = useState(String(c?.recall_weeks ?? defaultRecallWeeks(appliance)));
  const [recallTouched, setRecallTouched] = useState(false);
  const [, startSubmit] = useTransition();

  const action = props.mode === "edit"
    ? (_prev: ActionResult, fd: FormData) => saveCase(props.value.id, props.value.updated_at, fd)
    : (_prev: ActionResult, fd: FormData) => openCase(props.patientId, fd);
  const [state, formAction, isPending] = useActionState(
    withSuccessToast(action, t(props.mode === "edit" ? "patientDetail.editor.toast" : "patientDetail.editor.openToast")),
    initialState,
  );
  // Submit via onSubmit: React resets uncontrolled fields after an action-prop submit even on error.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startSubmit(() => formAction(fd));
  };

  const appliances = props.applianceOptions.includes(appliance) ? props.applianceOptions : [appliance, ...props.applianceOptions];
  const closed = phase === "completed" || phase === "discontinued";
  const showRetention = phase === "retention" || phase === "completed" || !!c?.retainer_upper || !!c?.retainer_lower;
  const field = (name: string, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div key={name}>
      <label htmlFor={`case-${name}`} className={labelClass}>{label}</label>
      <input id={`case-${name}`} name={name} className={`${inputClass} num`} {...extra} />
    </div>
  );
  const select = (name: string, label: string, options: { value: string; label: string }[], defaultValue: string, withNone = true) => (
    <div key={name}>
      <label htmlFor={`case-${name}`} className={labelClass}>{label}</label>
      <select id={`case-${name}`} name={name} defaultValue={defaultValue} className={inputClass}>
        {withNone && <option value="">{t("patientDetail.editor.notSet")}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );

  return (
    <details className="border-t border-[var(--color-border)] pt-3">
      <summary className={`${props.mode === "edit" ? buttonSecondary : buttonPrimary} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
        {t(props.mode === "edit" ? "patientDetail.editor.title" : "patientDetail.editor.openTitle")}
      </summary>
      <form onSubmit={onSubmit} className="mt-4 grid gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-3" noValidate>
        <div>
          <label htmlFor="case-phase" className={labelClass}>{t("patientDetail.editor.phase")}</label>
          <select id="case-phase" name="phase" value={phase} onChange={(e) => {
            setPhase(e.target.value);
            // Retention checks are anchored on the debond date, so it must exist.
            if (e.target.value === "retention" && !debond) setDebond(toISODate(todayInClinicTimezone()));
          }} className={inputClass}>
            {PHASES.filter((p) => c || (p !== "completed" && p !== "discontinued")).map((p) => <option key={p} value={p}>{phaseLabel(p, t)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="case-applianceType" className={labelClass}>{t("patientDetail.editor.appliance")}</label>
          <select
            id="case-applianceType"
            name="applianceType"
            value={appliance}
            onChange={(e) => {
              setAppliance(e.target.value);
              if (!recallTouched) setRecall(String(defaultRecallWeeks(e.target.value)));
            }}
            className={inputClass}
          >
            {appliances.map((a) => <option key={a} value={a}>{applianceLabel(a, t)}</option>)}
          </select>
        </div>
        {field("recallWeeks", t("patientDetail.editor.recall"), {
          type: "number", min: 1, max: 26, value: recall, onChange: (e) => { setRecall(e.target.value); setRecallTouched(true); },
        })}

        {appliance === "clear_aligners" && (
          <>
            {field("alignerBrand", t("patientDetail.editor.alignerBrand"), { type: "text", defaultValue: c?.aligner_brand ?? "", className: inputClass })}
            {field("alignerTotalTrays", t("patientDetail.editor.alignerTotal"), { type: "number", min: 1, defaultValue: c?.aligner_total_trays ?? "" })}
            {field("trayChangeDays", t("patientDetail.editor.trayDays"), { type: "number", min: 1, max: 60, defaultValue: c?.tray_change_days ?? 14 })}
          </>
        )}

        {field("consultationDate", t("patientDetail.editor.consultationDate"), { type: "date", defaultValue: c?.consultation_date ?? "" })}
        {field("startDate", t("patientDetail.editor.startDate"), { type: "date", defaultValue: c?.start_date ?? "" })}
        {field("debondDate", t("patientDetail.editor.debondDate"), { type: "date", value: debond, onChange: (e) => setDebond(e.target.value), required: phase === "retention" })}
        {closed && field("closedDate", t("patientDetail.editor.closedDate"), { type: "date", defaultValue: c?.closed_date ?? "" })}

        {select("angleClass", t("patientDetail.editor.angle"), ANGLES.map((a) => ({ value: a, label: angleLabel(a, t) })), c?.angle_class ?? "")}
        {field("overjetMm", t("patientDetail.editor.overjet"), { type: "number", step: "0.5", defaultValue: c?.overjet_mm ?? "" })}
        {field("overbiteMm", t("patientDetail.editor.overbite"), { type: "number", step: "0.5", defaultValue: c?.overbite_mm ?? "" })}

        <fieldset className="min-w-0 sm:col-span-2 lg:col-span-3">
          <legend className={labelClass}>{t("patientDetail.editor.problems")}</legend>
          <div className="flex flex-wrap gap-2">
            {PROBLEM_CODES.map((p) => (
              <label key={p} className={`${chipClass(false)} cursor-pointer has-[:checked]:border-[var(--color-ds-mist)] has-[:checked]:bg-[var(--color-ds-mist)] has-[:checked]:font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-primary)]`}>
                <input type="checkbox" name="problems" value={p} defaultChecked={c?.problems.includes(p)} className="sr-only" />
                {problemLabel(p, t)}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="case-extractions" className={labelClass}>{t("patientDetail.editor.extractions")}</label>
          <input id="case-extractions" name="extractions" defaultValue={c?.extractions.join(", ") ?? ""} aria-describedby="case-extractions-hint" className={`${inputClass} num`} />
          <p id="case-extractions-hint" className="mt-1 text-[12px] text-[var(--color-charcoal)]">{t("patientDetail.editor.extractionsHint")}</p>
        </div>
        {field("estimatedMonths", t("patientDetail.editor.estimated"), { type: "number", min: 1, max: 120, defaultValue: c?.estimated_months ?? "" })}

        <div className="sm:col-span-2 lg:col-span-3">
          <label htmlFor="case-problemNotes" className={labelClass}>{t("patientDetail.editor.problemNotes")}</label>
          <textarea id="case-problemNotes" name="problemNotes" rows={2} defaultValue={c?.problem_notes ?? ""} className={textareaClass} />
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label htmlFor="case-planNotes" className={labelClass}>{t("patientDetail.editor.planNotes")}</label>
          <textarea id="case-planNotes" name="planNotes" rows={2} defaultValue={c?.plan_notes ?? ""} className={textareaClass} />
        </div>

        {showRetention && (
          <>
            {select("retainerUpper", t("patientDetail.editor.retainerUpper"), RETAINER_CODES.map((r) => ({ value: r, label: retainerLabel(r, t) })), c?.retainer_upper ?? "")}
            {select("retainerLower", t("patientDetail.editor.retainerLower"), RETAINER_CODES.map((r) => ({ value: r, label: retainerLabel(r, t) })), c?.retainer_lower ?? "")}
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="case-retentionInstructions" className={labelClass}>{t("patientDetail.editor.retentionInstructions")}</label>
              <textarea id="case-retentionInstructions" name="retentionInstructions" rows={2} defaultValue={c?.retention_instructions ?? ""} className={textareaClass} />
            </div>
          </>
        )}
        {phase === "discontinued" && (
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="case-discontinuedReason" className={labelClass}>{t("patientDetail.editor.discontinuedReason")}</label>
            <textarea id="case-discontinuedReason" name="discontinuedReason" rows={2} defaultValue={c?.discontinued_reason ?? ""} className={textareaClass} />
          </div>
        )}

        {state.error && (
          <p role="alert" className="text-[13px] font-semibold text-[var(--color-overdue)] sm:col-span-2 lg:col-span-3">{state.error}</p>
        )}
        <div className="sm:col-span-2 lg:col-span-3 sm:max-w-xs">
          <SubmitButton pending={isPending}>{t(props.mode === "edit" ? "patientDetail.editor.save" : "patientDetail.editor.open")}</SubmitButton>
        </div>
      </form>
    </details>
  );
}
