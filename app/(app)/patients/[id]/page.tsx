import { ClinicalUnavailable } from "@/components/ClinicalUnavailable";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Phone, FilePdf, FileText } from "@phosphor-icons/react/dist/ssr";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import { contactOutcomeLabel, documentTypeLabel, followUpRiskLabel } from "@/lib/clinicalLabels";
import { todayInClinicTimezone, toISODate } from "@/lib/today";
import { formatContactDate, formatDate, formatShortDate } from "@/lib/format";
import {
  telLink, patientWhatsAppLink, allLanguageMessages, type MessageTemplates, type ReminderReason,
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
import { applianceLabel, phaseLabel } from "@/components/case/labels";
import { Panel, Tag, Empty, buttonPrimary, buttonSecondary, card, pageBody, PageHeader, type Tone } from "@/components/ui";
import type { ContactOutcome, FollowUpRisk } from "@/lib/supabase/enums";
import { loadCaseData, type DocRecord } from "./data";

const RISK_TONE: Record<FollowUpRisk, Tone> = { on_track: "ok", at_risk: "warning", lost: "critical" };

export default async function PatientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookieStore = await cookies();
  const isDemo = isDemoActive(cookieStore);
  const { t, locale } = await getT();
  const [me, supabase] = await Promise.all([getCurrentUser(), isDemo ? null : createClient()]);

  const data = await loadCaseData(id, supabase);
  if (data === null) notFound();
  if (data === "unavailable") return <ClinicalUnavailable href={`/patients/${id}`} />;
  const { patient, cases, openCase, careEvents, visits, risk } = data;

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
    if (dRes.error || cRes.error) return <ClinicalUnavailable href={`/patients/${id}`} />;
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
  const caseVisits = openCase ? visits.filter((v) => v.case_id === openCase.id) : [];
  const latest = caseVisits[0] ?? null;
  const caseEvents = openCase ? careEvents.filter((e) => e.case_id === openCase.id) : [];
  const earlier = cases.filter((c) => c.id !== openCase?.id);

  const clinicTemplates = (clinic?.message_templates ?? {}) as MessageTemplates;
  const defaultLang = clinicTemplates.default_lang ?? "en";
  const tel = contact ? telLink(contact) : null;
  const firstOverdue = caseEvents.find((e) => e.status === "overdue");
  const reminderReason: ReminderReason = firstOverdue ? "overdue" : "due_soon";
  const messagesByLang = allLanguageMessages(patient.name, reminderReason, firstOverdue?.name, clinicTemplates, clinicName);
  const whatsappByLang = {
    en: contact ? patientWhatsAppLink(contact, messagesByLang.en) : null,
    hi: contact ? patientWhatsAppLink(contact, messagesByLang.hi) : null,
    mr: contact ? patientWhatsAppLink(contact, messagesByLang.mr) : null,
  };

  const visitForm = openCase ? {
    patientId: id,
    caseId: openCase.id,
    phase: openCase.phase as CasePhase,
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
      {patient.status === "active" && <Tag tone={RISK_TONE[risk.risk]}>{followUpRiskLabel(risk.risk, t)}</Tag>}
    </span>
  );

  return (
    <>
      <nav aria-label={t("patientDetail.breadcrumb.aria")} className="mx-auto w-full max-w-6xl px-4 pt-6 text-[13px] text-[var(--color-charcoal)] md:px-8">
        <Link href="/patients" className="font-medium text-[var(--color-primary)] hover:underline">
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
            {/* Task 5's EditPatientData; the page passes PatientInput's keys plus the row version. */}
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
              } as unknown as Parameters<typeof EditPatientButton>[0]["patient"]}
            />
            <Link href={`/patients/${patient.id}/report`} className={buttonSecondary} title={t("patientDetail.header.reportTitle")}>
              <FileText size={16} weight="bold" className="text-[var(--color-primary)]" aria-hidden />
              {t("patientDetail.header.report")}
            </Link>
          </>
        }
      />

      <div className={`${pageBody} max-md:pb-20`}>
        {contact && (
          <PatientDetailInteractive
            patientName={patient.name}
            caseLabel={openCase ? `${phaseLabel(openCase.phase as CasePhase, t)} · ${applianceLabel(openCase.appliance_type, t)}` : null}
            visitForm={visitForm}
            wa={whatsappByLang[defaultLang]}
            whatsappByLang={whatsappByLang}
            messagesByLang={messagesByLang}
            defaultLang={defaultLang}
            documents={patientDocs}
          />
        )}

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1fr)_26rem] xl:items-start">
          {openCase ? (
            <CaseSummary
              t={t}
              locale={locale}
              today={today}
              c={openCase}
              latestVisit={latest}
              nextVisitDate={risk.next_visit_date}
              editor={<CaseEditor key={openCase.updated_at} mode="edit" patientId={id} applianceOptions={applianceOptions} value={openCase} />}
            />
          ) : (
            <Panel title={t("patientDetail.case.title")}>
              <div className="space-y-4 px-4 pb-5 pt-2 md:px-5">
                <p className="text-[14px] text-[var(--color-charcoal)]">{t("patientDetail.case.none")}</p>
                <CaseEditor mode="open" patientId={id} applianceOptions={applianceOptions} />
              </div>
            </Panel>
          )}

          {visitForm && (
            <div id="record-visit" tabIndex={-1} className="scroll-mt-20 xl:col-start-2 xl:row-span-6 xl:row-start-1">
              <Panel title={t("visits.form.title")}>
                <div className="px-4 pb-5 pt-2 md:px-5">
                  <VisitForm key={latest?.id ?? "first"} {...visitForm} />
                </div>
              </Panel>
            </div>
          )}

          {openCase && <CaseSchedule t={t} locale={locale} patientId={id} todayIso={todayIso} events={caseEvents} />}
          {openCase && <VisitHistory t={t} locale={locale} visits={caseVisits} />}

          {earlier.length > 0 && (
            <Panel title={t("patientDetail.earlier.title")} count={earlier.length}>
              <ul>
                {earlier.map((c) => (
                  <li key={c.id} className="border-t border-[var(--color-border)]/70 px-4 py-3 text-[14px]">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {applianceLabel(c.appliance_type, t)}
                      <Tag tone={c.phase === "completed" ? "ok" : "neutral"}>{phaseLabel(c.phase as CasePhase, t)}</Tag>
                    </p>
                    <p className="num text-[13px] text-[var(--color-charcoal)]">
                      {t("patientDetail.earlier.dates", {
                        from: formatDate(c.start_date ?? c.consultation_date ?? c.created_at.slice(0, 10), locale),
                        to: formatDate(c.closed_date, locale),
                      })}
                    </p>
                    {c.discontinued_reason && (
                      <p className="text-[13px]">{t("patientDetail.earlier.reason", { reason: c.discontinued_reason })}</p>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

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
              <Link href="/documents" className="text-[13px] font-medium text-[var(--color-primary)] hover:underline">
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
