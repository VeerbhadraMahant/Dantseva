"use client";

import { useState, useTransition } from "react";
import { updateOptionList } from "@/app/(app)/settings/actions";
import { showToast } from "@/components/Toaster";
import { inputClass, labelClass } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

const MAX_VALUES = 40;
const MAX_LENGTH = 40;

export function OptionListEditor({
  kind,
  initial,
  labels = {},
}: {
  kind: "wires" | "appliances";
  initial: string[];
  /** Display text for stored values that have one (known appliance codes). */
  labels?: Record<string, string>;
}) {
  const t = useT();
  const [values, setValues] = useState(initial);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startSave] = useTransition();
  const show = (v: string) => labels[v] ?? v;

  const add = () => {
    const v = draft.trim();
    if (!v) return;
    if (values.includes(v)) { setError(t("settings.options.duplicate")); return; }
    if (values.length >= MAX_VALUES) { setError(t("settings.error.optionsTooMany", { max: MAX_VALUES })); return; }
    setValues([...values, v]);
    setDraft("");
    setError(null);
  };

  const save = () => startSave(async () => {
    const result = await updateOptionList(kind, values);
    setError(result.error);
    if (!result.error) showToast(t("settings.options.toast"));
  });

  const id = `option-${kind}`;
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-[var(--color-charcoal)]">{t(kind === "wires" ? "settings.options.wiresHelp" : "settings.options.appliancesHelp")}</p>
      <ul className="flex flex-wrap gap-2" aria-label={t(kind === "wires" ? "settings.panel.wires" : "settings.panel.appliances")}>
        {values.map((v) => (
          <li key={v} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-[var(--color-border)] pl-4 pr-0 text-[14px]">
            <span className="wrap-anywhere">{show(v)}</span>
            <button
              type="button"
              onClick={() => setValues(values.filter((x) => x !== v))}
              aria-label={t("settings.options.remove", { value: show(v) })}
              className="flex size-11 items-center justify-center rounded-full text-[18px] leading-none text-[var(--color-charcoal)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-ds-mist)]"
            >
              <span aria-hidden>×</span>
            </button>
          </li>
        ))}
      </ul>
      <div>
        <label htmlFor={id} className={labelClass}>{t("settings.options.add")}</label>
        <div className="flex gap-2">
          <input
            id={id}
            value={draft}
            maxLength={MAX_LENGTH}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
            className={inputClass}
          />
          <button type="button" onClick={add} className="min-h-11 shrink-0 rounded-full border border-[var(--color-border)] px-5 text-[14px] font-medium [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--color-border-strong)]">
            {t("settings.options.addButton")}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-[var(--color-overdue)]">{error}</p>}
      <button
        type="button"
        onClick={save}
        disabled={pending}
        className="min-h-11 w-full rounded-full bg-[var(--color-ds-cyan)] px-4 text-[15px] font-semibold text-[var(--color-pc-ink)] transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-ds-cyan-hover)] disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? t("common.saving") : t("settings.options.save")}
      </button>
    </div>
  );
}
