"use client";

import Link from "next/link";
import { useState } from "react";
import { Phone, WhatsappLogo } from "@phosphor-icons/react";
import { useT } from "@/lib/i18n/provider";
import type { Translator } from "@/lib/i18n/translate-client";
import { ContactLogForm } from "@/components/ContactLogForm";
import { eventName } from "@/components/case/labels";
import { Badge, STATUS_BADGE } from "./StatusBadge";
import { caseLine } from "./labels";
import { SECTION_IDS, type RowLinks, type RowReason, type SectionId, type TodaySections, type WorklistRow } from "./types";

const SECTION_DOT: Record<SectionId, string> = {
  dueToday: "bg-[var(--color-pc-delivered)]",
  overdue: "bg-[var(--color-pc-overdue)]",
  retentionDue: "bg-[var(--color-pc-active)]",
  alignersOut: "bg-[var(--color-pc-risk)]",
  waiting: "bg-[var(--color-ds-ocean)]",
};

const actionPill =
  "relative z-10 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-white px-4 text-[13px] font-semibold text-[var(--color-pc-ink)] transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--color-border-strong)]";

function reasonText(r: RowReason, t: Translator): string {
  switch (r.code) {
    case "dueToday": return t("today.reason.dueToday");
    case "daysLate": return t("today.reason.daysLate", { count: r.days });
    case "noVisitBooked": return t("today.reason.noVisitBooked");
    case "unreachable": return t("today.reason.unreachable", { count: r.count });
    case "retention": return eventName(r.name, t);
    case "lastTray": return t("today.reason.lastTray");
    case "waiting": return t("today.reason.waiting", { count: r.weeks });
  }
}

function Row({ row, links }: { row: WorklistRow; links: RowLinks }) {
  const t = useT();
  const [logging, setLogging] = useState<"call" | "whatsapp" | null>(null);
  const badge = STATUS_BADGE[row.status];
  const detail = [caseLine(row, t), reasonText(row.reason, t)].filter(Boolean).join(" · ");

  return (
    <li className="row-hover border-t border-[var(--color-border)] first:border-t-0">
      <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2 py-2 pl-1">
        <div className="min-w-0 basis-full flex-1 sm:basis-56">
          <Link data-row-link href={`/patients/${row.id}?case=${row.caseId}`} aria-describedby={`case-${row.caseId}`}
            className="inline-flex min-h-11 items-center text-[15px] font-semibold hover:underline after:absolute after:inset-0 after:content-['']">
            {row.name}
            {row.age !== null && <span className="ml-1.5 font-medium text-pc-muted">{t("today.row.age", { age: row.age })}</span>}
          </Link>
          <p id={`case-${row.caseId}`} className="-mt-2.5 text-[13px] font-medium text-pc-muted">{detail}</p>
        </div>
        <Badge tone={badge.tone}>{t(badge.label)}</Badge>
        <div className="flex items-center gap-2">
          {links.whatsapp && (
            <a
              href={links.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("today.action.whatsappAria", { name: row.name })}
              onClick={() => setLogging("whatsapp")}
              className={actionPill}
            >
              <WhatsappLogo size={16} aria-hidden /> {t("today.action.whatsapp")}
            </a>
          )}
          {links.tel ? (
            <a
              href={links.tel}
              aria-label={t("today.action.callAria", { name: row.name })}
              onClick={() => setLogging("call")}
              className={actionPill}
            >
              <Phone size={16} aria-hidden /> {t("today.action.call")}
            </a>
          ) : (
            <span className="text-[13px] text-pc-muted">{t("today.row.noPhone")}</span>
          )}
        </div>
      </div>
      {logging && (
        <div className="pb-3 pl-1">
          <ContactLogForm patientId={row.id} defaultChannel={logging} />
        </div>
      )}
    </li>
  );
}

/** Five sections in the landing preview's order; an empty section collapses to one line. */
export function TodayWorklist({ sections, links }: { sections: TodaySections; links: Record<string, RowLinks> }) {
  const t = useT();
  return (
    <div className="space-y-3">
      {SECTION_IDS.map((id) => {
        const rows = sections[id];
        return (
          <section
            key={id}
            aria-labelledby={`sec-${id}`}
            className="rounded-[var(--radius-cards)] border border-[var(--color-border)] bg-white px-4 py-2 sm:px-5"
          >
            <div className="flex min-h-11 items-center gap-2.5">
              <span aria-hidden className={`size-2 shrink-0 rounded-full ${SECTION_DOT[id]}`} />
              <h2 id={`sec-${id}`} className="flex-1 text-[15px] font-semibold">{t(`today.section.${id}`)}</h2>
              <span className="rounded-full bg-[var(--color-ds-mist)] px-2.5 text-[12px] font-semibold leading-5 tabular-nums">{rows.length}</span>
            </div>
            {rows.length === 0 ? (
              <p className="pb-2 text-[13px] text-pc-muted">{t(`today.empty.${id}`)}</p>
            ) : (
              <ul className="border-t border-[var(--color-border)]">
                {rows.map((row) => (
                  <Row key={row.caseId} row={row} links={links[row.caseId] ?? { tel: null, whatsapp: null }} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
