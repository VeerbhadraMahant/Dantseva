import { defineArea } from "../define";

// Area: public landing page (app/page.tsx). Keys are prefixed "landing.".
// See docs/I18N.md and lib/i18n/GLOSSARY.md.
export const landing = defineArea({
  en: {
    "landing.meta.title": "Dantseva",
    "landing.meta.description": "Treatment plans and recall visits for your orthodontic practice.",
    "landing.tagline": "Treatment plans and recall visits for your orthodontic practice.",
    "landing.cta.create": "Create your clinic account",
    "landing.cta.signIn": "Sign in",
    "landing.headline": "Every brace, every aligner, every next visit.",
    "landing.arch.l1": "Next visit 14 Jan",
    "landing.arch.l2": "Next visit 2 Feb",
    "landing.arch.l3": "Next visit 21 Feb",
    "landing.arch.overdue": "Overdue 3 days",
    "landing.arch.alt": "Illustration: sample follow-up dates on an upper dental arch.",
    "landing.band.1": "A Today list of every patient who is due or overdue.",
    "landing.band.2": "Braces and aligner cases tracked, with the next visit always booked.",
    "landing.band.3": "Fees, and WhatsApp reminders in English, Hindi and Marathi.",
  },
  hi: {
    "landing.meta.title": "Dantseva",
    "landing.meta.description": "आपकी ऑर्थोडॉन्टिक प्रैक्टिस के लिए उपचार योजनाएँ और रीकॉल विज़िट।",
    "landing.tagline": "आपकी ऑर्थोडॉन्टिक प्रैक्टिस के लिए उपचार योजनाएँ और रीकॉल विज़िट।",
    "landing.cta.create": "अपने क्लिनिक का खाता बनाएँ",
    "landing.cta.signIn": "साइन इन करें",
    "landing.headline": "हर ब्रेस, हर अलाइनर, हर अगली विज़िट।",
    "landing.arch.l1": "अगली विज़िट 14 जन.",
    "landing.arch.l2": "अगली विज़िट 2 फ़र.",
    "landing.arch.l3": "अगली विज़िट 21 फ़र.",
    "landing.arch.overdue": "3 दिन से बकाया",
    "landing.arch.alt": "चित्र: ऊपरी दाँतों की कतार पर नमूना फ़ॉलो-अप तारीख़ें।",
    "landing.band.1": "आज की सूची में हर वह मरीज़ जिसकी विज़िट होनी है या छूट चुकी है।",
    "landing.band.2": "ब्रेस और अलाइनर केस पर नज़र, और अगली विज़िट हमेशा तय।",
    "landing.band.3": "फ़ीस, और अंग्रेज़ी, हिंदी व मराठी में व्हाट्सऐप रिमाइंडर।",
  },
  mr: {
    "landing.meta.title": "Dantseva",
    "landing.meta.description": "तुमच्या ऑर्थोडॉन्टिक प्रॅक्टिससाठी उपचार योजना आणि रिकॉल भेटी.",
    "landing.tagline": "तुमच्या ऑर्थोडॉन्टिक प्रॅक्टिससाठी उपचार योजना आणि रिकॉल भेटी.",
    "landing.cta.create": "तुमच्या क्लिनिकचे खाते तयार करा",
    "landing.cta.signIn": "साइन इन करा",
    "landing.headline": "प्रत्येक ब्रेस, प्रत्येक अलाइनर, प्रत्येक पुढची भेट.",
    "landing.arch.l1": "पुढची भेट 14 जाने.",
    "landing.arch.l2": "पुढची भेट 2 फेब्रु.",
    "landing.arch.l3": "पुढची भेट 21 फेब्रु.",
    "landing.arch.overdue": "3 दिवस उशीर",
    "landing.arch.alt": "चित्र: वरच्या दातांच्या कमानीवर नमुना फॉलो-अप तारखा.",
    "landing.band.1": "आजच्या यादीत भेट देय असलेला किंवा चुकलेला प्रत्येक रुग्ण.",
    "landing.band.2": "ब्रेस आणि अलाइनर केसांवर लक्ष, आणि पुढची भेट नेहमी ठरलेली.",
    "landing.band.3": "फी, आणि इंग्रजी, हिंदी व मराठीत व्हॉट्सअॅप रिमाइंडर.",
  },
});

/** Keys whose hi/mr value is intentionally identical to English (brand names, units). */
export const untranslated: string[] = ["landing.meta.title"];
