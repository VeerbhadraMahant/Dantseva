import { fmtDay, istDay } from "./dates";
import type { Locale } from "@/lib/i18n/config";

// Message content, shown in its own language whatever the page language is (not UI strings).
const MESSAGES: { lang: Locale; tag: string; text: (date: string) => string }[] = [
  {
    lang: "en",
    tag: "English",
    text: (d) => `Hello, this is a reminder that Aarav's next braces visit is on ${d}. Reply 1 to confirm or 2 to change the date.`,
  },
  {
    lang: "hi",
    tag: "हिंदी",
    text: (d) => `नमस्ते, यह याद दिलाने के लिए है कि आरव की अगली ब्रेस विज़िट ${d} को है। पुष्टि के लिए 1 भेजें या तारीख़ बदलने के लिए 2 भेजें।`,
  },
  {
    lang: "mr",
    tag: "मराठी",
    text: (d) => `नमस्कार, आरवची पुढची ब्रेस भेट ${d} रोजी आहे, याची ही आठवण. पुष्टीसाठी 1 पाठवा किंवा तारीख बदलण्यासाठी 2 पाठवा.`,
  },
];

/** Three plain speech bubbles, one per language. Plain text, no controls, no logo. */
export function ReminderBubbles() {
  const day = istDay(42);
  return (
    <ul className="grid gap-3 rounded-[24px] bg-[var(--color-surface-3)] p-4 sm:p-6">
      {MESSAGES.map((m) => (
        <li
          key={m.lang}
          lang={m.lang}
          className="max-w-[34rem] rounded-[20px] rounded-tl-[6px] border border-[var(--color-border)] bg-white p-4 text-[15px] font-medium leading-relaxed text-[var(--color-pc-ink)] odd:mr-auto even:ml-auto even:rounded-tl-[20px] even:rounded-tr-[6px]"
        >
          <span className="mb-2 inline-block rounded-full bg-[var(--color-ds-mist)] px-2.5 py-0.5 text-[12px] font-semibold">{m.tag}</span>
          <p>{m.text(fmtDay(day, m.lang, { weekday: "long", day: "numeric", month: "long" }))}</p>
        </li>
      ))}
    </ul>
  );
}
