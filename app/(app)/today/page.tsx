import { getT } from "@/lib/i18n/server";
import { makeTranslator } from "@/lib/i18n/translate";
import { reminderItem } from "@/components/today/labels";
import { intlLocale } from "@/lib/i18n/intl";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClinicSnapshot } from "@/lib/snapshot";
import { parseLocalDate } from "@/lib/format";
import { patientWhatsAppLink, reminderMessage, telLink, type MessageTemplates, type ReminderReason } from "@/lib/whatsapp";
import { HeroCard } from "@/components/today/HeroCard";
import { QuickActions } from "@/components/today/QuickActions";
import { TodayWorklist } from "@/components/today/TodayWorklist";
import { SECTION_IDS, type RowLinks, type SectionId, type WorklistRow } from "@/components/today/types";
import { buildToday } from "./view-model";

const REASON: Record<SectionId, ReminderReason> = { dueToday: "due_soon", overdue: "at_risk", retentionDue: "due_soon", alignersOut: "due_soon", waiting: "due_soon" };

export default async function TodayPage() {
  const [me, snapshot, { t, locale }] = await Promise.all([getCurrentUser(), getClinicSnapshot(), getT()]);
  const { today: todayIso, clinic } = snapshot;
  const rows = snapshot.caseRows ?? snapshot.rows;
  const today = parseLocalDate(todayIso);
  const sections = buildToday(rows, today, clinic);

  // Reminder text uses the clinic's own templates and default language.
  const supabase = me.isDemo ? null : await createClient();
  const { data: clinicRow } = supabase
    ? await supabase.from("clinics").select("message_templates").eq("id", me.clinicId).single()
    : { data: null };
  const templates = (clinicRow?.message_templates ?? {}) as MessageTemplates;
  const lang = templates.default_lang ?? "en";
  const messageT = makeTranslator(lang);

  const links: Record<string, RowLinks> = {};
  for (const id of SECTION_IDS) {
    for (const row of sections[id] as WorklistRow[]) {
      const reason: ReminderReason = row.status === "lost" ? "lost" : REASON[id];
      const item = reminderItem(row, row.reason.code === "retention" ? row.reason.name : undefined, messageT);
      links[row.caseId] = {
        tel: row.phone ? telLink(row.phone) : null,
        whatsapp: row.phone ? patientWhatsAppLink(row.phone, reminderMessage(row.name, reason, item, templates, lang, clinic.name)) : null,
      };
    }
  }

  const counts = Object.fromEntries(SECTION_IDS.map((id) => [id, sections[id].length])) as Record<SectionId, number>;
  const totalActive = rows.filter((r) => r.openCase && r.status === "active").length;
  const dateLabel = today.toLocaleDateString(intlLocale(locale), { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="pc-scope min-h-dvh px-4 pb-12 pt-6 md:px-8 md:pt-9">
      <div className="mx-auto max-w-6xl space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[40px] md:text-[44px]">{t("today.welcome", { name: me.fullName })}</h1>
            <p className="mt-1 text-[14px] text-pc-muted">{dateLabel}</p>
          </div>
          <QuickActions />
        </header>
        <HeroCard counts={counts} totalActive={totalActive} />
        <TodayWorklist sections={sections} links={links} />
      </div>
    </div>
  );
}
