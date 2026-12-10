# Dantseva glossary (English / Hindi / Marathi)

Use these exact terms everywhere so the same concept never has two names on
screen. If a term you need is missing, add a row here in the same change.

> **Review required.** These translations were drafted without a clinician
> review. A Clinical Lead (a Hindi- and Marathi-speaking orthodontist) must review and
> sign off the glossary and all clinical strings before clinical use.

## Style guide

- **Register:** formal and respectful. Hindi uses "आप" forms (e.g. "दर्ज करें",
  never "दर्ज कर"); Marathi uses "तुम्ही" forms (e.g. "तपासा", "निवडा").
- **Buttons and labels:** short, verb-first imperatives. Sentence case (Devanagari
  has no case; keep English source in sentence case, not Title Case).
- **Natural over literal:** clinic staff in India already say "OPD",
  "scan", "X-ray" in Hindi/Marathi speech, so these stay in Latin letters where
  the table says so. Translate the surrounding sentence, not the acronym.
- **Keep as-is (never translate):** brand names (Dantseva, WhatsApp), units
  (mm, kg, cm, mg), drug names, and numerals. Numbers always use Latin digits (0-9).
- **Dates:** use `formatDate(iso, locale)` from `lib/format.ts`; never hand-build.
- **Placeholders:** keep `{name}`, `{count}` etc. exactly; word order may change.
- **Gender:** the patient is always female; use feminine forms where the
  language requires (Hindi "मरीज़ ... रही है", Marathi "रुग्ण ... आहे").
- **Tone for alerts:** calm and factual, not alarming. Never use colour or icons
  alone; keep the text label.

## Terms

| English | Hindi | Marathi | Note |
|---|---|---|---|
| Dantseva | Dantseva | Dantseva | Brand, untranslated |
| WhatsApp | WhatsApp | WhatsApp | Brand, untranslated |
| Patient | मरीज़ | रुग्ण | Use for the person in the register |
| Braces | ब्रेसेस | ब्रेसेस | |
| Clear aligners | क्लियर अलाइनर | क्लियर अलाइनर | |
| Retainer | रिटेनर | रिटेनर | |
| Debond | डिबॉन्ड | डीबॉन्ड | Brackets removed at the end of active treatment |
| Archwire | आर्चवायर | आर्चवायर | |
| Appointment | अपॉइंटमेंट | अपॉइंटमेंट | |
| Guardian | अभिभावक | पालक | For patients under 18 |
| Weeks | सप्ताह | आठवडे | |
| Days | दिन | दिवस | |
| Scan / X-ray | स्कैन (एक्स-रे) | स्कॅन (एक्स-रे) | "स्कैन" is the everyday word |
| Weight | वज़न | वजन | |
| Height | कद | उंची | |
| BMI | BMI | BMI | |
| Blood test | ख़ून की जाँच | रक्त तपासणी | |
| Urine test | पेशाब की जाँच | लघवी तपासणी | |
| Lab report | लैब रिपोर्ट | लॅब रिपोर्ट | |
| Blood group | ब्लड ग्रुप | रक्तगट | |
| Visit | विज़िट | भेट | In prose: "जाँच के लिए आना" / "तपासणीसाठी येणे" |
| Next visit | अगली विज़िट | पुढील भेट | |
| Follow-up | फ़ॉलो-अप | पाठपुरावा | Hindi staff use "फ़ॉलो-अप" |
| Overdue | विलंबित | उशीर झालेले | Status badge; prose: "समय पर नहीं आईं" / "वेळेवर आल्या नाहीत" |
| Due | देय | देय | |
| Due today | आज देय | आज देय | |
| Upcoming | आगामी | आगामी | |
| At risk | जोखिम में | जोखमीत | Status badge |
| High risk | उच्च जोखिम | उच्च जोखीम | |
| Lost to follow-up | संपर्क टूट गया | संपर्क तुटला | Status badge; prose: "फ़ॉलो-अप छूट गया" / "पाठपुरावा सुटला" |
| On track | समय पर | नियमित | Status badge |
| Done / completed | पूर्ण | पूर्ण | |
| Missed | छूटा हुआ | चुकलेले | |
| Call queue | कॉल सूची | कॉल यादी | |
| Call | कॉल | कॉल | |
| Contact attempt | संपर्क का प्रयास | संपर्काचा प्रयत्न | |
| Contact log | संपर्क विवरण | संपर्क नोंद | |
| Mark as done | पूर्ण चिह्नित करें | पूर्ण म्हणून नोंदवा | |
| Did not answer | फ़ोन नहीं उठाया | फोन उचलला नाही | |
| OPD register | OPD रजिस्टर | OPD नोंदवही | "OPD" kept in Latin |
| OPD | OPD | OPD | |
| Document | दस्तावेज़ | कागदपत्र | |
| Documents | दस्तावेज़ | कागदपत्रे | |
| OCR (text recognition) | OCR (लिखावट पहचान) | OCR (मजकूर ओळख) | |
| Scan a document (camera) | दस्तावेज़ स्कैन करें | कागदपत्र स्कॅन करा | |
| Assign to patient | मरीज़ से जोड़ें | रुग्णाशी जोडा | |
| Case paper | केस पेपर | केस पेपर | |
| Alert | चेतावनी | सूचना | |
| Symptoms | लक्षण | लक्षणे | |
| Medicine / prescription | दवा / पर्चा | औषध / प्रिस्क्रिप्शन | |
| Diet / nutrition | आहार / पोषण | आहार / पोषण | |
| Counselling | परामर्श | समुपदेशन | |
| Voice notes | आवाज़ नोट | व्हॉइस नोट | |
| Clinic | क्लिनिक | क्लिनिक | |
| Doctor | डॉक्टर | डॉक्टर | |
| Staff | स्टाफ़ | कर्मचारी | Role label; Hindi staff say "स्टाफ़" |
| Role | भूमिका | भूमिका | |
| Settings | सेटिंग्स | सेटिंग्ज | |
| Thresholds | सीमा-मान | मर्यादा मूल्ये | Alert cut-offs (e.g. BP, Hb) |
| Protocol | प्रोटोकॉल | प्रोटोकॉल | |
| Protocol sign-off | प्रोटोकॉल की स्वीकृति | प्रोटोकॉल मंजुरी | Clinical Lead approves the clinic's protocol |
| Clinical Lead | क्लिनिकल लीड | क्लिनिकल लीड | |
| QR health card | QR हेल्थ कार्ड | QR हेल्थ कार्ड | |
| Scan QR card | QR कार्ड स्कैन करें | QR कार्ड स्कॅन करा | |
| Health card | हेल्थ कार्ड | हेल्थ कार्ड | |
| Timeline | समयरेखा | कालरेषा | |
| Report | रिपोर्ट | अहवाल | |
| One-page report | एक-पृष्ठ रिपोर्ट | एक-पानी अहवाल | |
| Print | प्रिंट करें | प्रिंट करा | |
| Search | खोजें | शोधा | |
| Sign in | साइन इन करें | साइन इन करा | |
| Sign up | साइन अप करें | साइन अप करा | |
| Sign out | साइन आउट करें | साइन आउट करा | |
| Password | पासवर्ड | पासवर्ड | |
| Phone number | फ़ोन नंबर | फोन नंबर | |
| Address | पता | पत्ता | |
| Age | आयु | वय | |
| Language | भाषा | भाषा | |
| Offline | ऑफ़लाइन | ऑफलाइन | |
| Sync | सिंक | सिंक | |
