import { parseLocalDate } from "./format";

export type CareEventKind = "visit" | "records";
export type ScheduleAnchor = "start" | "debond";

export interface ScheduleTemplateItem {
  id: string;
  code: string;
  name: string;
  kind: "visit" | "records";
  anchor: ScheduleAnchor;
  offsetStartDays: number;
  offsetEndDays: number;
  isCritical: boolean;
}

export interface GeneratedCareEvent {
  templateItemId: string;
  name: string;
  kind: CareEventKind;
  dueFrom: Date;
  dueTo: Date;
  /** "past_at_generation" when the whole window had closed before the event was created; nothing to chase. */
  skippedReason: string | null;
}

export const DEFAULT_ORTHO_SCHEDULE: Omit<ScheduleTemplateItem, "id">[] = [
  { code: "progress_records", name: "Progress records", kind: "records", anchor: "start", offsetStartDays: 300, offsetEndDays: 390, isCritical: false },
  { code: "final_records", name: "Final records", kind: "records", anchor: "debond", offsetStartDays: 0, offsetEndDays: 14, isCritical: false },
  { code: "retention_1m", name: "Retainer check, 1 month", kind: "visit", anchor: "debond", offsetStartDays: 28, offsetEndDays: 42, isCritical: true },
  { code: "retention_3m", name: "Retainer check, 3 months", kind: "visit", anchor: "debond", offsetStartDays: 84, offsetEndDays: 105, isCritical: true },
  { code: "retention_6m", name: "Retainer check, 6 months", kind: "visit", anchor: "debond", offsetStartDays: 175, offsetEndDays: 196, isCritical: true },
  { code: "retention_12m", name: "Retainer check, 12 months", kind: "visit", anchor: "debond", offsetStartDays: 358, offsetEndDays: 379, isCritical: true },
  { code: "retention_24m", name: "Retainer check, 24 months", kind: "visit", anchor: "debond", offsetStartDays: 723, offsetEndDays: 744, isCritical: true },
];

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Pure: items whose anchor date is known and that do not exist yet for the case. */
export function generateCaseSchedule(
  anchors: { startDate: string | null; debondDate: string | null },
  template: ScheduleTemplateItem[],
  existingTemplateItemIds: Set<string>,
  today: Date
): GeneratedCareEvent[] {
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const events: GeneratedCareEvent[] = [];
  for (const item of template) {
    const anchor = item.anchor === "start" ? anchors.startDate : anchors.debondDate;
    if (!anchor || existingTemplateItemIds.has(item.id)) continue;
    const base = parseLocalDate(anchor);
    const dueFrom = addDays(base, item.offsetStartDays);
    const dueTo = addDays(base, item.offsetEndDays);
    const closed = Date.UTC(dueTo.getFullYear(), dueTo.getMonth(), dueTo.getDate()) < todayUTC;
    events.push({ templateItemId: item.id, name: item.name, kind: item.kind, dueFrom, dueTo, skippedReason: closed ? "past_at_generation" : null });
  }
  return events;
}
