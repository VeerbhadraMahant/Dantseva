import { getT } from "@/lib/i18n/server";
import { dentalLabel } from "@/lib/dental";
import { fmtDay, istDay } from "./dates";

const field = "flex min-h-11 items-center rounded-full border border-[var(--color-border-strong)] bg-white px-4 text-[15px] font-medium";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="mb-1 text-[13px] font-medium text-[var(--color-pc-muted)]">{label}</div>
      {children}
    </div>
  );
}

/** Static visit-form fragment in the app's real form style. One role="img"; nothing is focusable. */
export async function VisitFormPreview() {
  const { t, locale } = await getT();
  const next = fmtDay(istDay(14), locale, { day: "numeric", month: "long" });
  return (
    <div role="img" aria-label={t("landing.visit.label")} className="rounded-[24px] border border-[var(--color-border)] bg-white p-5 sm:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <p className="text-[15px] font-semibold text-[var(--color-ds-ocean)] sm:col-span-2">
          {dentalLabel({ specialty: "prosthodontics", treatment: "crown", teeth: [26] }, t)}
        </p>
        <Field label={t("visits.form.type")}><div className={field}>{t("visits.type.start")}</div></Field>
        <Field label={t("visits.form.visitDate")}><div className={field}>{fmtDay(istDay(), locale, { day: "numeric", month: "long" })}</div></Field>
        <div className="sm:col-span-2">
          <Field label={t("visits.form.notes")}><div className={`${field} rounded-xl py-3`}>{t("landing.visit.notes")}</div></Field>
        </div>
        <div className="sm:col-span-2">
          <Field label={t("landing.visit.next")}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className={`${field} min-w-[11rem]`}><span className="num">{next}</span></div>
              <span className="text-[13px] font-medium text-[var(--color-pc-muted)]">{t("landing.visit.inWeeks", { count: 2 })}</span>
              <span className="rounded-full bg-[var(--color-ds-mist)] px-2.5 py-0.5 text-[12px] font-semibold">{t("landing.visit.required")}</span>
            </div>
          </Field>
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <span className="inline-flex min-h-11 items-center rounded-full bg-ds-cyan px-5 text-[14px] font-semibold text-[var(--color-pc-ink)]">
          {t("landing.visit.save")}
        </span>
      </div>
    </div>
  );
}
