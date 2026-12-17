import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Phone, FilePdf, FileText } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/server";
import { dentalLabel, specialtyLabel } from "@/lib/dental";
import { getDisabledTreatments } from "@/lib/dental-settings";
import { makeTranslator } from "@/lib/i18n/translate";
import { getT } from "@/lib/i18n/server";
import { CLINICAL_UNAVAILABLE } from "@/lib/clinicalRead";
import { contactOutcomeLabel, documentTypeLabel, followUpRiskLabel } from "@/lib/clinicalLabels";
import { todayInClinicTimezone, toISODate } from "@/lib/today";
import { formatContactDate, formatDate, formatShortDate } from "@/lib/format";
import {
  telLink, patientWhatsAppLink, reminderMessage, type MessageTemplates, type SupportedLanguage,
} from "@/lib/whatsapp";
import { getCurrentUser, isDemoActive } from "@/lib/auth";
import { ageOn, contactPhone, DEFAULT_WIRES, estimatedTray, KNOWN_APPLIANCES, type CasePhase } from "@/lib/ortho";
import { DEMO_CLINIC } from "@/lib/demo-data";
import { VisitForm } from "@/components/VisitForm";
import { EditPatientButton } from "@/components/EditPatientModal";
import { PatientDetailInteractive } from "@/components/PatientDetailInteractive";
import { DocumentUploader } from "@/components/DocumentUploader";
import { OcrRetryButton } from "@/components/OcrRetryButton";
import { OcrPageReview } from "@/components/OcrPageReview";
import { DeleteDocumentButton } from "@/components/DeleteDocumentButton";
import { CaseSummary } from "@/components/case/CaseSummary";
import { CaseEditor } from "@/components/case/CaseEditor";
import { CaseSchedule } from "@/components/case/CaseSchedule";
import { VisitHistory } from "@/components/case/VisitHistory";
import { eventName, phaseLabel } from "@/components/case/labels";
import { Panel, Tag, Empty, buttonPrimary, buttonSecondary, card, pageBody, PageHeader, type Tone } from "@/components/ui";
import type { ContactOutcome, FollowUpRisk } from "@/lib/supabase/enums";
import { loadCaseData, selectCase, type DocRecord } from "./data";

const RISK_TONE: Record<FollowUpRisk, Tone> = { on_track: "ok", at_risk: "warning", lost: "critical" };

export default async function PatientDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ case?: string | string[] }>;
}) {
  const [{ id }, { case: caseId }] = await Promise.all([params, searchParams]);
  const cookieStore = await cookies();
  const isDemo = isDemoActive(cookieStore);
  const { t, locale } = await getT();
  const [me, supabase] = await Promise.all([getCurrentUser(), isDemo ? null : createClient()]);

  const [data, disabledTreatments] = await Promise.all([loadCaseData(id, supabase), getDisabledTreatments()]);
  if (data === null) notFound();
  // The app error boundary shows the retry state; no clinical figure is rendered without a successful read.
  if (data === "unavailable") throw new Error(CLINICAL_UNAVAILABLE);
  const { patient, cases } = data;
  // A stale or foreign case link must never silently target a different case.
  const selected = selectCase(cases, caseId);
  if (caseId !== undefined && !selected) notFound();
  const followUp = selected?.followUp;
  const openCase = selected?.followUp ? selected.record : null;
  const ortho = (selected?.record.specialty ?? "orthodontics") === "orthodontics";

  let documents: DocRecord[] = data.documents ?? [];
  let contacts = data.contacts ?? [];
  let clinic: { name: string | null; message_templates: unknown; wire_options: string[]; appliance_options: string[] } | null = null;
  if (supabase) {
    const [dRes, cRes, clRes] = await Promise.all([
      supabase.from("documents")
        .select("id, doc_type, doc_date, storage_path, ocr_text, ocr_pages, ocr_reviewed_at, created_at")
        .eq("patient_id", id).order("created_at", { ascending: false }),
      supabase.from("contact_log").select("id, channel, outcome, notes, created_at")
        .eq("patient_id", id).order("created_at", { ascending: false }).limit(20),
      supabase.from("clinics").select("name, message_templates, wire_options, appliance_options").eq("id", patient.clinic_id).single(),
    ]);
    if (dRes.error || cRes.error) throw new Error(CLINICAL_UNAVAILABLE);
    documents = (dRes.data ?? []) as DocRecord[];
    contacts = (cRes.data ?? []) as typeof contacts;
    clinic = clRes.data;
  }
  const wires = clinic?.wire_options ?? [...DEFAULT_WIRES];
  const applianceOptions = clinic?.appliance_options ?? [...KNOWN_APPLIANCES];
  const clinicName = clinic?.name ?? DEMO_CLINIC.name;

  const { data: signed } = (supabase && documents.length)
    ? await supabase.storage.from("documents").createSignedUrls(documents.map((d) => d.storage_path), 300)
    : { data: [] };
  const urlByPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  const patientDocs = documents.map((d) => ({
    id: d.id,
    doc_type: d.doc_type,
    doc_date: d.doc_date,
    storage_path: d.storage_path,
    ocr_text: d.ocr_text ?? null,
    ocr_pages: d.ocr_pages,
    ocr_reviewed_at: d.ocr_reviewed_at,
    url: d.data_url ?? urlByPath.get(d.storage_path) ?? null,
    created_at: d.created_at,
  }));

  const today = todayInClinicTimezone();
  const todayIso = toISODate(today);
  const age = ageOn(patient.date_of_birth, today);
  const contact = contactPhone({ phone: patient.phone, guardianPhone: patient.guardian_phone, dateOfBirth: patient.date_of_birth }, today);
  const latest = selected?.visits[0] ?? null;
  const caseEvents = ortho ? selected?.careEvents ?? [] : [];

  const clinicTemplates = (clinic?.message_templates ?? {}) as MessageTemplates;
  const defaultLang = clinicTemplates.default_lang ?? "en";
  const tel = contact ? telLink(contact) : null;
  const nextDate = followUp?.nextVisitDate;
  const overdue = caseEvents.find((e) => e.status === "overdue");
  const due = overdue ?? caseEvents.find((e) => e.status === "due");
  const late = Boolean(overdue || (nextDate && nextDate < todayIso));
  const message = (lang: SupportedLanguage) => {
    const translate = makeTranslator(lang);
    const item = due && (overdue || !late)
      ? eventName(due.name, translate)
      : specialtyLabel(openCase?.specialty ?? "orthodontics", translate);
    return reminderMessage(patient.name, late ? "overdue" : "due_soon", item, clinicTemplates, lang, clinicName);
  };
  const messagesByLang = { en: message("en"), hi: message("hi"), mr: message("mr") };
  const link = (lang: SupportedLanguage) => contact && (due || nextDate) ? patientWhatsAppLink(contact, messagesByLang[lang]) : null;
  const whatsappByLang = { en: link("en"), hi: link("hi"), mr: link("mr") };

  const visitForm = openCase ? {
    patientId: id,
    caseId: openCase.id,
    phase: openCase.phase as CasePhase,
    specialty: openCase.specialty,
    caseLabel: dentalLabel(openCase, t),
    appliance: openCase.appliance_type,
    recallWeeks: openCase.recall_weeks,
    wires,
    lastUpperWire: latest?.upper_wire ?? null,
    lastLowerWire: latest?.lower_wire ?? null,
    trayHint: latest?.aligner_tray != null
      ? estimatedTray({ trayReached: latest.aligner_tray, visitDate: latest.visit_date, trayChangeDays: openCase.tray_change_days }, today)
      : null,
  } : null;

  const meta = (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {age !== null && <span className="num">{t("patientDetail.header.ageYears", { age })}</span>}
      {patient.guardian_name && <span>{t("patientDetail.header.guardian", { name: patient.guardian_name })}</span>}
      <span className="num">{contact ?? t("patientDetail.header.noPhone")}</span>
      {patient.status === "active" && followUp && <Tag tone={RISK_TONE[followUp.risk]}>{followUpRiskLabel(followUp.risk, t)}</Tag>}
    </span>
  );

  return (
    <>
      <nav aria-label={t("patientDetail.breadcrumb.aria")} className="mx-auto w-full max-w-6xl px-4 pt-6 text-[13px] text-[var(--color-charcoal)] md:px-8">
        <Link href="/patients" className="inline-flex min-h-11 items-center font-medium text-[var(--color-primary)] hover:underline">
          {t("patientDetail.breadcrumb.patients")}
        </Link>
        {patient.clinic_patient_no ? <span className="num"> / #{patient.clinic_patient_no}</span> : null}
      </nav>
      <PageHeader
        title={patient.name}
        meta={meta}
        actions={
          <>
            {openCase && <a href="#record-visit" className={buttonPrimary}>{t("patientDetail.header.recordVisit")}</a>}
            {tel && (
              <a href={tel} className={buttonSecondary}>
                <Phone size={15} weight="fill" aria-hidden /> {t("patientDetail.header.call")}
              </a>
            )}
            <EditPatientButton
              patient={{
                id: patient.id,
                name: patient.name,
                clinicPatientNo: patient.clinic_patient_no,
                dateOfBirth: patient.date_of_birth,
                sex: patient.sex,
                phone: patient.phone,
                guardianName: patient.guardian_name,
                guardianRelation: patient.guardian_relation,
                guardianPhone: patient.guardian_phone,
                referredBy: patient.referred_by,
                updatedAt: patient.updated_at,
              }}
            />
            <Link href={`/patients/${patient.id}/report${selected ? `?case=${selected.record.id}` : ""}`} className={buttonSecondary} title={t("patientDetail.header.reportTitle")}>
              <FileText size={16} weight="bold" className="text-[var(--color-primary)]" aria-hidden />
              {t("patientDetail.header.report")}
            </Link>
          </>
        }
      />

      <div className={`${pageBody} max-md:pb-20`}>
        <div className={`${card} space-y-3 p-4`}>
          {cases.length ? (
            <nav aria-label={t("patientDetail.case.list")} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {cases.map(({ record: c, followUp: status }) => {
                const current = selected?.record.id === c.id;
                return (
                  <Link
                    key={c.id}
                    href={`/patients/${patient.id}?case=${c.id}`}
                    scroll={false}
                    aria-current={current ? "page" : undefined}
                    className={`min-w-0 rounded-xl border px-3 py-2 text-[14px] hover:border-[var(--color-primary)] ${
                      current ? "border-[var(--color-primary)] bg-[var(--color-ds-mist)]" : "border-[var(--color-border)]"
                    }`}
                  >
                    <span className="block font-semibold">{dentalLabel(c, t)}</span>
                    <span className="num text-[13px] text-[var(--color-charcoal)]">
                      {phaseLabel(c.phase as CasePhase, t)} · {formatDate(c.start_date ?? c.consultation_date ?? c.created_at.slice(0, 10), locale)}
                      {status?.nextVisitDate && ` · ${t("patientDetail.visits.next", { date: formatShortDate(status.nextVisitDate, locale) })}`}
                    </span>
                  </Link>
                );
              })}
            </nav>
          ) : <p className="text-[14px]">{t("patientDetail.case.none")}</p>}
          <CaseEditor key={`open-${selected?.record.id}-${cases.length}`} mode="open" patientId={id} applianceOptions={applianceOptions} disabledTreatments={disabledTreatments} />
        </div>

        {openCase && visitForm && (
          <PatientDetailInteractive
            key={openCase.id}
            patientName={patient.name}
            caseLabel={visitForm.caseLabel}
            visitForm={visitForm}
            wa={whatsappByLang[defaultLang]}
            whatsappByLang={whatsappByLang}
            messagesByLang={messagesByLang}
            defaultLang={defaultLang}
            documents={patientDocs}
          />
        )}

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1fr)_26rem] xl:items-start">
          {selected && (
            <CaseSummary
              key={selected.record.id}
              t={t}
              locale={locale}
              today={today}
              c={selected.record}
              latestVisit={latest}
              nextVisitDate={nextDate ?? null}
              editor={openCase && <CaseEditor key={openCase.updated_at} mode="edit" patientId={id} applianceOptions={applianceOptions} disabledTreatments={disabledTreatments} value={openCase} />}
            />
          )}

          {visitForm && (
            <div id="record-visit" tabIndex={-1} className="scroll-mt-20 xl:col-start-2 xl:row-span-6 xl:row-start-1">
              <Panel title={t("visits.form.title")}>
                <div className="px-4 pb-5 pt-2 md:px-5">
                  <VisitForm key={`${visitForm.caseId}-${latest?.id ?? "first"}-${visitForm.phase}-${visitForm.appliance}`} {...visitForm} />
                </div>
              </Panel>
            </div>
          )}

          {openCase && ortho && <CaseSchedule t={t} locale={locale} patientId={id} todayIso={todayIso} events={caseEvents} />}
          {selected && <VisitHistory t={t} locale={locale} visits={selected.visits} />}

          <Panel title={t("patientDetail.panel.contacts")} count={contacts.length}>
            {contacts.length === 0 ? (
              <Empty>{t("patientDetail.contacts.empty")}</Empty>
            ) : (
              <ul>
                {contacts.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 border-t border-[var(--color-border)]/70 px-4 py-3 text-[13px]">
                    <span>
                      {c.channel === "whatsapp" ? t("clinical.channel.whatsapp") : t("clinical.channel.call")} ·{" "}
                      <span className="font-medium">{contactOutcomeLabel(c.outcome as ContactOutcome, t)}</span>
                    </span>
                    <time dateTime={c.created_at} className="num text-[12px] text-[var(--color-charcoal)]">
                      {formatContactDate(c.created_at, locale)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title={t("patientDetail.panel.documents")}
            count={documents.length}
            action={
              <Link href="/documents" className="inline-flex min-h-11 items-center text-[13px] font-medium text-[var(--color-primary)] hover:underline">
                {t("patientDetail.documents.upload")}
              </Link>
            }
          >
            <div className="p-4 pb-0">
              <DocumentUploader clinicId={me.clinicId} isDemo={Boolean(me.isDemo)} patientId={id} />
            </div>
            {documents.length === 0 ? (
              <Empty>{t("patientDetail.documents.empty")}</Empty>
            ) : (
              <ul className="grid grid-cols-2 gap-3 p-4">
                {documents.map((doc) => {
                  const url = doc.data_url ?? urlByPath.get(doc.storage_path) ?? null;
                  const isImage = /\.(jpe?g|png|webp)$/i.test(doc.storage_path) || Boolean(doc.data_url?.startsWith("data:image/"));
                  return (
                    <li key={doc.id} className={`flex flex-col overflow-hidden ${card} rounded-xl bg-[var(--color-background)]`}>
                      <a href={url ?? undefined} target="_blank" rel="noreferrer" className="block hover:opacity-90">
                        {url && isImage ? (
                          // eslint-disable-next-line @next/next/no-img-element -- private signed URL, not an optimizable static asset
                          <img src={url} alt="" loading="lazy" className="h-28 w-full object-cover" />
                        ) : (
                          <div className="flex h-28 items-center justify-center bg-[var(--color-surface-1)]">
                            <FilePdf size={32} className="text-[var(--color-charcoal)]" aria-hidden />
                          </div>
                        )}
                        <p className="px-2 py-1.5 text-[12px]">
                          <span className="font-medium">{documentTypeLabel(doc.doc_type, t)}</span>{" "}
                          <span className="num text-[var(--color-charcoal)]">{formatShortDate(doc.doc_date ?? doc.created_at, locale)}</span>
                        </p>
                      </a>
                      <div className="px-2 pb-2">
                        <OcrPageReview id={doc.id} coverage={doc.ocr_pages} reviewed={Boolean(doc.ocr_reviewed_at)} doctor={me.role === "doctor" && !isDemo} />
                        {url && !doc.ocr_reviewed_at && <OcrRetryButton documentId={doc.id} url={url} path={doc.storage_path} isDemo={isDemo} />}
                      </div>
                      {me.role === "doctor" && (
                        <div className="mt-auto px-2 pb-2">
                          <DeleteDocumentButton documentId={doc.id} compact />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
