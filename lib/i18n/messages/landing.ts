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
  },
  hi: {
    "landing.meta.title": "Dantseva",
    "landing.meta.description": "आपकी ऑर्थोडॉन्टिक प्रैक्टिस के लिए उपचार योजनाएँ और रीकॉल विज़िट।",
    "landing.tagline": "आपकी ऑर्थोडॉन्टिक प्रैक्टिस के लिए उपचार योजनाएँ और रीकॉल विज़िट।",
    "landing.cta.create": "अपने क्लिनिक का खाता बनाएँ",
    "landing.cta.signIn": "साइन इन करें",
  },
  mr: {
    "landing.meta.title": "Dantseva",
    "landing.meta.description": "तुमच्या ऑर्थोडॉन्टिक प्रॅक्टिससाठी उपचार योजना आणि रिकॉल भेटी.",
    "landing.tagline": "तुमच्या ऑर्थोडॉन्टिक प्रॅक्टिससाठी उपचार योजना आणि रिकॉल भेटी.",
    "landing.cta.create": "तुमच्या क्लिनिकचे खाते तयार करा",
    "landing.cta.signIn": "साइन इन करा",
  },
});

/** Keys whose hi/mr value is intentionally identical to English (brand names, units). */
export const untranslated: string[] = ["landing.meta.title"];
