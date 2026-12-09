/** India-only phone normalization and WhatsApp/tel deep links for the call queue. */

/** Strips formatting and adds the +91 country code to a 10-digit Indian mobile number. */
export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  if (digits.length === 13 && digits.startsWith("091")) return digits.slice(1);
  return null;
}

export function telLink(phone: string): string | null {
  const normalized = normalizeIndianPhone(phone);
  return normalized ? `tel:+${normalized}` : null;
}

export function whatsAppLink(phone: string, message: string): string | null {
  const normalized = normalizeIndianPhone(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/** Gate all outgoing patient links behind an explicit release configuration. */
export function isPatientSharingEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_PATIENT_SHARING === "1";
}

export function patientWhatsAppLink(phone: string, message: string): string | null {
  return isPatientSharingEnabled() ? whatsAppLink(phone, message) : null;
}

export type ReminderReason = "overdue" | "due_soon" | "at_risk" | "lost";
export type SupportedLanguage = "en" | "hi" | "mr";

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "hi", label: "Hindi", nativeLabel: "हिंदी" },
  { code: "mr", label: "Marathi", nativeLabel: "मराठी" },
];

/** Single-language template set */
export type ReasonTemplates = Partial<Record<ReminderReason, string>>;

/**
 * Per-clinic overrides, stored in clinics.message_templates (Settings).
 * Supports both legacy flat format { overdue: "..." } and multi-lingual format
 * { en: { ... }, hi: { ... }, mr: { ... }, default_lang?: "en" | "hi" | "mr" }.
 */
export type MessageTemplates = ReasonTemplates & {
  en?: ReasonTemplates;
  hi?: ReasonTemplates;
  mr?: ReasonTemplates;
  default_lang?: SupportedLanguage;
};

export const DEFAULT_TEMPLATES: Record<SupportedLanguage, Record<ReminderReason, string>> = {
  en: {
    overdue:
      "Hello, this is {clinic}. {name}'s {item} appointment for braces or aligners is overdue. Please visit us at the earliest, or call us to book a new time.",
    due_soon:
      "Hello, a reminder from {clinic}: {name}'s {item} appointment is coming up. Please visit the clinic or call us to confirm a time.",
    at_risk:
      "Hello, we missed {name} at the last appointment at {clinic}. To keep braces or aligner treatment on track, please call us to book a new appointment.",
    lost:
      "Hello, it has been a while since we saw {name} at {clinic}. Treatment and retainer checks depend on regular visits. Please call us to book an appointment.",
  },
  hi: {
    overdue:
      "नमस्ते, {clinic} से संदेश: {name} जी, ब्रेसेस या अलाइनर की आपकी {item} अपॉइंटमेंट की तारीख निकल चुकी है। कृपया जल्द से जल्द क्लिनिक आएं या नया समय तय करने के लिए संपर्क करें।",
    due_soon:
      "नमस्ते, {clinic} की ओर से याद दिलाना: {name} जी, आपकी {item} अपॉइंटमेंट का समय नज़दीक है। कृपया क्लिनिक आएं या समय तय करने के लिए कॉल करें।",
    at_risk:
      "नमस्ते, {clinic} से संदेश: {name} जी, आप अपनी पिछली अपॉइंटमेंट पर नहीं आ सके। ब्रेसेस या अलाइनर का इलाज समय पर चलता रहे, इसके लिए कृपया कॉल करके नई अपॉइंटमेंट लें।",
    lost:
      "नमस्ते, {clinic} से संदेश: {name} जी, काफ़ी समय से आपका क्लिनिक आना नहीं हुआ है। इलाज और रिटेनर की जाँच के लिए नियमित विज़िट ज़रूरी है। कृपया कॉल करके अपॉइंटमेंट लें।",
  },
  mr: {
    overdue:
      "नमस्कार, {clinic} कडून संदेश: {name}, ब्रेसेस किंवा अलाइनरची आपली {item} अपॉइंटमेंट उलटून गेली आहे. कृपया लवकरात लवकर क्लिनिकला भेट द्या किंवा नवीन वेळ ठरवण्यासाठी संपर्क करा.",
    due_soon:
      "नमस्कार, {clinic} कडून आठवण: {name}, आपली {item} अपॉइंटमेंट जवळ आली आहे. कृपया क्लिनिकला भेट द्या किंवा वेळ ठरवण्यासाठी कॉल करा.",
    at_risk:
      "नमस्कार, {clinic} कडून संदेश: {name}, आपण मागच्या अपॉइंटमेंटला येऊ शकला नाहीत. ब्रेसेस किंवा अलाइनरचे उपचार वेळेवर सुरू राहावेत यासाठी कृपया कॉल करून नवीन अपॉइंटमेंट घ्या.",
    lost:
      "नमस्कार, {clinic} कडून संदेश: {name}, बऱ्याच दिवसांत आपण क्लिनिकमध्ये आलेला नाहीत. उपचार आणि रिटेनर तपासणीसाठी नियमित भेटी आवश्यक आहेत. कृपया कॉल करून अपॉइंटमेंट घ्या.",
  },
};

const DEFAULT_ITEM_LABEL: Record<SupportedLanguage, string> = {
  en: "checkup",
  hi: "नियमित जांच",
  mr: "नियमित तपासणी",
};

const DEFAULT_CLINIC_LABEL: Record<SupportedLanguage, string> = {
  en: "the clinic",
  hi: "क्लिनिक",
  mr: "क्लिनिक",
};

/**
 * Resolves template text for a given reason and language, handling both legacy flat
 * templates and nested multi-lingual templates.
 */
export function resolveTemplateText(
  reason: ReminderReason,
  lang: SupportedLanguage = "en",
  templates?: MessageTemplates
): string {
  if (!templates) return DEFAULT_TEMPLATES[lang][reason];

  // 1. Check nested language block (e.g. templates.hi?.overdue)
  const nested = templates[lang] as ReasonTemplates | undefined;
  if (nested?.[reason]?.trim()) {
    return nested[reason]!.trim();
  }

  // 2. Check legacy flat format if language is 'en' (e.g. templates.overdue)
  if (lang === "en" && templates[reason]?.trim()) {
    return templates[reason]!.trim();
  }

  // 3. Fallback to built-in default for this language
  return DEFAULT_TEMPLATES[lang][reason];
}

/** Fills a clinic's template (or default) with patient name, item name, and clinic name. */
export function reminderMessage(
  patientName: string,
  reason: ReminderReason,
  careEventName?: string,
  templates?: MessageTemplates,
  lang: SupportedLanguage = "en",
  clinicName?: string
): string {
  const template = resolveTemplateText(reason, lang, templates);
  const item = careEventName?.trim() || DEFAULT_ITEM_LABEL[lang];
  const clinic = clinicName?.trim() || DEFAULT_CLINIC_LABEL[lang];

  return template
    .replace(/\{name\}/g, patientName)
    .replace(/\{item\}/g, item)
    .replace(/\{clinic\}/g, clinic);
}

/** Generates reminder messages for all 3 supported languages at once. */
export function allLanguageMessages(
  patientName: string,
  reason: ReminderReason,
  careEventName?: string,
  templates?: MessageTemplates,
  clinicName?: string
): Record<SupportedLanguage, string> {
  return {
    en: reminderMessage(patientName, reason, careEventName, templates, "en", clinicName),
    hi: reminderMessage(patientName, reason, careEventName, templates, "hi", clinicName),
    mr: reminderMessage(patientName, reason, careEventName, templates, "mr", clinicName),
  };
}
