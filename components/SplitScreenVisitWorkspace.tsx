"use client";

import { useEffect, useState } from "react";
import { X, MagnifyingGlassPlus, MagnifyingGlassMinus, FileText, FilePdf, Check, ClipboardText, Columns } from "@phosphor-icons/react";
import { VisitForm, type VisitFormProps } from "@/components/VisitForm";
import { formatShortDate } from "@/lib/format";
import { useLocale, useT } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/messages";

export interface PatientDocument {
  id: string;
  doc_type: string;
  doc_date: string | null;
  storage_path: string;
  ocr_text: string | null;
  ocr_reviewed_at?: string | null;
  url: string | null;
  created_at: string;
}

interface SplitScreenVisitWorkspaceProps {
  patientName: string;
  /** Specialty, treatment and teeth of the selected case, shown beside the name. */
  caseLabel: string | null;
  documents: PatientDocument[];
  initialDocId?: string | null;
  isOpen: boolean;
  onClose: () => void;
  /** The same visit form as the case page. */
  visitForm: Omit<VisitFormProps, "appendNotes" | "onSaved">;
}

const DOC_TYPE_KEYS: Record<string, MessageKey> = {
  report: "clinical.docTypeLong.report",
  scan: "clinical.docTypeLong.scan",
  prescription: "clinical.docTypeLong.prescription",
  case_paper: "clinical.docTypeLong.case_paper",
  register_page: "clinical.docTypeLong.register_page",
  other: "clinical.docTypeLong.other",
};

const toolButton =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 text-[12px] font-medium text-[var(--color-foreground)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--color-border-strong)]";

export function SplitScreenVisitWorkspace({
  patientName, caseLabel, documents, initialDocId, isOpen, onClose, visitForm,
}: SplitScreenVisitWorkspaceProps) {
  const t = useT();
  const locale = useLocale();
  const docLabel = (type: string) => (DOC_TYPE_KEYS[type] ? t(DOC_TYPE_KEYS[type]) : type);
  const [selectedDocId, setSelectedDocId] = useState<string>(initialDocId ?? (documents[0]?.id || ""));
  const [zoom, setZoom] = useState<number>(1);
  const [showOcr, setShowOcr] = useState<boolean>(false);
  const [copiedOcr, setCopiedOcr] = useState<boolean>(false);
  const [append, setAppend] = useState<{ id: number; text: string } | null>(null);
  const appendNote = (text: string) => setAppend((prev) => ({ id: (prev?.id ?? 0) + 1, text }));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const currentDoc = documents.find((d) => d.id === selectedDocId) ?? documents[0];
  const isImage = currentDoc ? /\.(jpe?g|png|webp)$/i.test(currentDoc.storage_path) : false;

  const handleCopyOcrToNotes = () => {
    if (!currentDoc?.ocr_text || !currentDoc.ocr_reviewed_at) return;
    appendNote(t("visits.split.ocrNotePrefix", { text: currentDoc.ocr_text }));
    setCopiedOcr(true);
    setTimeout(() => setCopiedOcr(false), 1500);
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={t("visits.split.dialogAria")} className="fixed inset-0 z-50 flex flex-col bg-[var(--color-canvas)]">
      <header className="flex min-h-14 items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-background)] px-4 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <Columns size={20} className="shrink-0 text-[var(--color-primary)]" aria-hidden />
          <h2 className="min-w-0 truncate text-[15px] font-semibold">
            {t("visits.split.title")}
            <span className="ml-2 text-[13px] font-medium text-[var(--color-charcoal)]">
              {patientName}{caseLabel ? ` · ${caseLabel}` : ""}
            </span>
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-[12px] text-[var(--color-charcoal)] md:inline">{t("visits.split.hint")}</span>
          <button type="button" onClick={onClose} className={toolButton} aria-label={t("visits.split.closeAria")} title={t("visits.split.closeTitle")}>
            <X size={18} />
          </button>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-2">
        <div className="flex h-full flex-col overflow-hidden border-[var(--color-border)] bg-[var(--color-surface-2)] max-lg:max-h-[45vh] lg:border-r">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2">
            <div className="flex min-w-[200px] flex-1 items-center gap-2">
              <span className="text-[12px] font-medium text-[var(--color-charcoal)]">{t("visits.split.document")}</span>
              {documents.length > 0 ? (
                <select
                  value={selectedDocId}
                  onChange={(e) => {
                    setSelectedDocId(e.target.value);
                    setZoom(1);
                  }}
                  className="min-h-9 max-w-xs flex-1 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-background)] px-3 text-[13px] font-medium"
                >
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {docLabel(d.doc_type)} · {formatShortDate(d.doc_date ?? d.created_at, locale)}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-[12px] text-[var(--color-charcoal)]">{t("visits.split.noDocs")}</span>
              )}
            </div>

            {currentDoc && (
              <div className="flex items-center gap-1">
                {isImage && (
                  <>
                    <button type="button" onClick={() => setZoom((z) => Math.max(0.6, z - 0.2))} className={toolButton} title={t("visits.split.zoomOut")} aria-label={t("visits.split.zoomOut")}>
                      <MagnifyingGlassMinus size={15} />
                    </button>
                    <span className="num px-1.5 text-[12px] text-[var(--color-charcoal)]">{Math.round(zoom * 100)}%</span>
                    <button type="button" onClick={() => setZoom((z) => Math.min(2.5, z + 0.2))} className={toolButton} title={t("visits.split.zoomIn")} aria-label={t("visits.split.zoomIn")}>
                      <MagnifyingGlassPlus size={15} />
                    </button>
                    <button type="button" onClick={() => setZoom(1)} className={toolButton} title={t("visits.split.zoomReset")}>
                      {t("visits.split.reset")}
                    </button>
                  </>
                )}
                {currentDoc.ocr_text && (
                  <button
                    type="button"
                    onClick={() => setShowOcr((s) => !s)}
                    aria-pressed={showOcr}
                    className={`${toolButton} gap-1.5 ${showOcr ? "!border-[var(--color-ds-mist)] !bg-[var(--color-ds-mist)] font-semibold" : ""}`}
                  >
                    <FileText size={14} />
                    {showOcr ? t("visits.split.hideOcr") : t("visits.split.viewOcr")}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-auto p-4">
            {currentDoc ? (
              isImage && currentDoc.url ? (
                <div className="flex min-h-full items-center justify-center transition-transform duration-100" style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={currentDoc.url} alt={t("visits.split.imageAlt")} className="max-h-[70vh] max-w-full border border-[var(--color-border)] bg-white object-contain" />
                </div>
              ) : currentDoc.url ? (
                <div className="h-full min-h-[400px] w-full border border-[var(--color-border)] bg-white">
                  <iframe src={currentDoc.url} title={t("visits.split.pdfTitle")} className="h-full min-h-[450px] w-full" />
                </div>
              ) : (
                <div className="p-8 text-center text-[var(--color-charcoal)]">
                  <FilePdf size={48} className="mx-auto mb-2 opacity-50" />
                  <p>{t("visits.split.urlExpired")}</p>
                </div>
              )
            ) : (
              <div className="max-w-sm p-8 text-center text-[var(--color-charcoal)]">
                <FileText size={48} className="mx-auto mb-2 opacity-40" />
                <p className="text-[14px] font-medium">{t("visits.split.noAttached")}</p>
                <p className="mt-1 text-[12px]">{t("visits.split.noAttachedHint")}</p>
              </div>
            )}

            {showOcr && currentDoc?.ocr_text && (
              <div className="absolute inset-x-3 bottom-3 top-auto z-10 flex max-h-[45%] flex-col rounded-[20px] border border-[var(--color-border-strong)] bg-[var(--color-background)] p-3">
                <div className="mb-2 flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-1.5">
                  <span className="flex items-center gap-1.5 text-[12px] font-medium">
                    <FileText size={14} className="text-[var(--color-primary)]" />
                    {t("visits.split.ocrLayer")}{!currentDoc.ocr_reviewed_at && ` · ${t("visits.split.ocrUnverified")}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyOcrToNotes}
                      disabled={!currentDoc.ocr_reviewed_at}
                      title={currentDoc.ocr_reviewed_at ? undefined : t("visits.split.ocrNeedsReview")}
                      className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[var(--color-ds-cyan)] px-3 text-[12px] font-semibold text-[var(--color-pc-ink)] disabled:cursor-not-allowed disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-ds-cyan-hover)]"
                    >
                      {copiedOcr ? <Check size={12} /> : <ClipboardText size={12} />}
                      {copiedOcr ? t("visits.split.ocrCopied") : t("visits.split.ocrInsert")}
                    </button>
                    <button type="button" onClick={() => setShowOcr(false)} aria-label={t("visits.split.ocrClose")} className={toolButton}>
                      <X size={15} />
                    </button>
                  </div>
                </div>
                <pre className="flex-1 overflow-auto whitespace-pre-wrap rounded-xl bg-[var(--color-surface-1)] p-2 font-mono text-[11px] leading-relaxed text-[var(--color-charcoal)]">
                  {currentDoc.ocr_text}
                </pre>
              </div>
            )}
          </div>
        </div>

        <div className="flex h-full flex-col overflow-y-auto bg-[var(--color-background)] p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
            <h3 className="text-[15px] font-semibold">{t("visits.form.title")}</h3>
            {currentDoc && (
              <button
                type="button"
                onClick={() => appendNote(t("visits.split.tagText", { docType: docLabel(currentDoc.doc_type), date: formatShortDate(currentDoc.doc_date ?? currentDoc.created_at, locale) }))}
                className="min-h-9 rounded-full px-3 text-[13px] font-medium text-[var(--color-primary)] hover:underline"
              >
                {t("visits.split.tagDoc")}
              </button>
            )}
          </div>
          <VisitForm key={visitForm.caseId} {...visitForm} appendNotes={append} onSaved={onClose} />
        </div>
      </div>
    </div>
  );
}
