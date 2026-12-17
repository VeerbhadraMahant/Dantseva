import type { Translator } from "./i18n/translate-client";
import type { MessageKey } from "./i18n/messages";

export const CATALOG: Record<string, readonly string[]> = {
  general: ["checkup", "filling", "cleaning", "extraction"],
  orthodontics: ["orthodontic_care"],
  prosthodontics: ["crown", "bridge", "denture", "veneer"],
  pedodontics: ["pediatric_restoration", "pulpotomy", "pulpectomy", "space_maintainer"],
  endodontics: ["root_canal", "retreatment", "apicoectomy"],
  periodontics: ["scaling", "root_planing", "gum_surgery"],
  oral_surgery: ["surgical_extraction", "impaction", "biopsy"],
  implantology: ["implant_placement", "implant_restoration", "implant_review"],
  conservative: ["composite", "inlay", "onlay"],
  oral_medicine: ["diagnosis", "oral_lesion", "radiograph"],
  cosmetic: ["whitening", "bonding", "smile_design"],
  preventive: ["fluoride", "sealant"],
};

export const TREATMENTS = Object.values(CATALOG).flat();

export function firstEnabledSpecialty(disabled: string[] = []): string {
  if (!disabled.includes("orthodontic_care")) return "orthodontics";
  return Object.keys(CATALOG).find((s) => CATALOG[s].some((id) => !disabled.includes(id))) ?? "orthodontics";
}

export function isTreatment(specialty: string, treatment: string): boolean {
  return Object.hasOwn(CATALOG, specialty) && CATALOG[specialty].includes(treatment);
}

export function isTooth(n: number): boolean {
  return Number.isInteger(n) && /^([1-4][1-8]|[5-8][1-5])$/.test(String(n));
}

export function specialtyLabel(s: string, t: Translator): string {
  return Object.hasOwn(CATALOG, s) ? t(`dental.specialties.${s}` as MessageKey) : s;
}

export function treatmentLabel(id: string, t: Translator): string {
  return TREATMENTS.includes(id) ? t(`dental.treatments.${id}` as MessageKey) : id;
}

export interface DentalCase {
  specialty: string;
  treatment: string;
  teeth: number[];
}

export function dentalLabel(c: Partial<DentalCase>, t: Translator): string {
  const specialty = c.specialty ?? "orthodontics";
  const parts = [specialtyLabel(specialty, t)];
  if (c.treatment && c.treatment !== "orthodontic_care") parts.push(treatmentLabel(c.treatment, t));
  if (c.teeth?.length) parts.push(c.teeth.join(", "));
  return parts.join(" · ");
}

export function readDentalCase(form: FormData): DentalCase | null {
  const specialty = String(form.get("specialty") ?? "orthodontics");
  const treatment = String(form.get("treatment") ?? "orthodontic_care");
  const teeth = form.getAll("teeth").map(String);
  if (!isTreatment(specialty, treatment) || teeth.some((n) => !/^\d{2}$/.test(n) || !isTooth(Number(n)))) return null;
  return { specialty, treatment, teeth: [...new Set(teeth.map(Number))].sort((a, b) => a - b) };
}
