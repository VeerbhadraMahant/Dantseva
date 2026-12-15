import { defineArea } from "../define";

// Area: public landing page (app/page.tsx). Keys are prefixed "landing.".
// See docs/I18N.md and lib/i18n/GLOSSARY.md. hi and mr are drafts awaiting native-speaker review.
export const landing = defineArea({
  en: {
    "landing.meta.title": "Dantseva",
    "landing.meta.description":
      "Manage dental treatments, visits and follow-ups in one patient record. Dantseva helps multispecialty dental clinics track each case and send WhatsApp reminders.",
    "landing.cta.create": "Create your clinic account",
    "landing.cta.signIn": "Sign in",
    "landing.headline": "One patient record for every dental specialty.",
    "landing.lead":
      "Track a root canal, a crown and braces for the same patient. Each treatment has its own visits and follow-ups. Your front desk sees who’s due today and who needs a call.",

    "landing.preview.label":
      "Sample Today list in five groups: due today, overdue, retention checks, aligners running out and waiting to start.",
    "landing.preview.title": "Today",
    "landing.group.due": "Due today",
    "landing.group.overdue": "Overdue",
    "landing.group.retention": "Retention checks",
    "landing.group.aligners": "Aligners running out",
    "landing.group.waiting": "Waiting to start",
    "landing.preview.adjustment": "Braces adjustment",
    "landing.preview.rootCanal": "Root canal · 36",
    "landing.preview.filling": "Filling · 75",
    "landing.preview.crown": "Crown fitting",
    "landing.preview.implant": "Implant review",
    "landing.preview.daysLate": "{count} days late",
    "landing.preview.retainer": "6-month retainer check",
    "landing.preview.lastTray": "Last tray before next visit",
    "landing.preview.records": "Records done 5 weeks ago",
    "landing.preview.status.due": "Due",
    "landing.preview.status.atRisk": "At risk",
    "landing.preview.status.lost": "Lost",
    "landing.preview.status.waiting": "Waiting",
    "landing.preview.whatsapp": "WhatsApp",
    "landing.preview.call": "Call",

    "landing.today.title": "Start the morning with one list for the whole clinic.",
    "landing.today.body":
      "See which treatment each visit is for. Call or open WhatsApp from the list, then log the outcome so everyone can see when the patient was contacted.",
    "landing.today.due": "Patients whose next visit is today.",
    "landing.today.overdue": "At risk after 7 days late, lost after 30. You can change both.",
    "landing.today.retention": "Retainer checks 1, 3, 6, 12 and 24 months after debond.",
    "landing.today.aligners": "Patients who will finish their last tray before the next visit.",
    "landing.today.waiting": "Consultation or records done, but no start date after 30 days.",
    "landing.log.label":
      "Sample contact log for one patient with three entries: a WhatsApp reminder, a call with no answer, and a call where the patient agreed to visit.",
    "landing.log.title": "Contact log",
    "landing.log.e1": "WhatsApp sent, reminder",
    "landing.log.e2": "Called, no answer",
    "landing.log.e3": "Called, will visit Friday",
    "landing.log.t1": "Today, 09:05",
    "landing.log.t2": "Yesterday, 17:40",
    "landing.log.t3": "3 days ago, 11:20",

    "landing.visit.title": "Record the visit and set the next date.",
    "landing.visit.body":
      "Select the treatment and mark the teeth involved. Add a note for the next visit, such as which crown is due back from the lab.",
    "landing.visit.label":
      "Sample crown visit for tooth 26 with a fitting booked in two weeks.",
    "landing.visit.notes": "Impression sent to the lab. Fit crown on 26 at the next visit.",
    "landing.visit.next": "Next visit",
    "landing.visit.inWeeks": "in {count} weeks",
    "landing.visit.required": "Required",
    "landing.visit.save": "Save visit",

    "landing.case.title": "Follow a braces case through its last retainer check.",
    "landing.case.body":
      "Orthodontic cases keep the appliance, wire or aligner tray with each visit. Retainer checks follow the date the braces come off, even when the patient starts another treatment.",
    "landing.case.label":
      "Case timeline: consultation, records, bonding, adjustments every 6 weeks, debond, then retainer checks at 1, 3, 6, 12 and 24 months.",
    "landing.case.consultation": "Consultation",
    "landing.case.records": "Records",
    "landing.case.bonding": "Bonding",
    "landing.case.adjustments": "Adjustments every 6 weeks",
    "landing.case.debond": "Debond",
    "landing.case.retainer": "Retainer checks, in months",
    "landing.case.s1": "Class II div 1",
    "landing.case.s2": "Overjet 6 mm",
    "landing.case.s3": "Metal braces",
    "landing.case.s4": "Extractions 14, 24",
    "landing.case.s5": "22 months planned",

    "landing.remind.title": "Reminders in English, Hindi and Marathi.",
    "landing.remind.body":
      "For a child, the message goes to the parent's number. Once the patient turns 18, it goes to their own. Staff check each message and send it with one tap.",
    "landing.remind.label": "Sample reminder messages in English, Hindi and Marathi.",

    "landing.practice.title": "Made for a working practice.",
    "landing.practice.fees.title": "Fees and balance",
    "landing.practice.fees.body":
      "Record each treatment’s agreed fee and payments. Check the outstanding balance in the case record.",
    "landing.practice.excel.title": "Your Excel sheet",
    "landing.practice.excel.body":
      "Upload an .xlsx or .csv file and match your columns to import existing patients.",
    "landing.practice.phone.title": "Phone or desk",
    "landing.practice.phone.body":
      "Log visits on a phone in the operatory. Entries made offline sync when the signal returns.",
    "landing.practice.clinic.title": "Your clinic only",
    "landing.practice.clinic.body": "Each clinic sees only its own patients, and only the doctor can delete records.",

    "landing.close.title": "Start with tomorrow's list.",
    "landing.footer.note": "Names, dates and numbers on this page are made up.",
  },
  hi: {
    "landing.meta.title": "Dantseva",
    "landing.meta.description":
      "एक ही मरीज़ के रिकॉर्ड में सभी दंत उपचार, विज़िट और फ़ॉलो-अप दर्ज करें। Dantseva से अपने डेंटल क्लिनिक के हर विभाग के केस देखें और WhatsApp रिमाइंडर भेजें।",
    "landing.cta.create": "अपने क्लिनिक का खाता बनाएँ",
    "landing.cta.signIn": "साइन इन करें",
    "landing.headline": "हर दंत उपचार के लिए एक ही मरीज़ रिकॉर्ड।",
    "landing.lead":
      "एक ही मरीज़ के रूट कैनाल, क्राउन और ब्रेसेस का रिकॉर्ड साथ रखें। हर उपचार की विज़िट और फ़ॉलो-अप अलग हैं। फ्रंट डेस्क पर देखें कि आज किसकी विज़िट है और किसे कॉल करना है।",

    "landing.preview.label":
      "आज की नमूना सूची, पाँच समूहों में: आज देय, विलंबित, रिटेंशन जाँच, खत्म होते अलाइनर और शुरू होने की प्रतीक्षा।",
    "landing.preview.title": "आज",
    "landing.group.due": "आज देय",
    "landing.group.overdue": "विलंबित",
    "landing.group.retention": "रिटेंशन जाँच",
    "landing.group.aligners": "खत्म होते अलाइनर",
    "landing.group.waiting": "शुरू होने की प्रतीक्षा",
    "landing.preview.adjustment": "ब्रेसेस एडजस्टमेंट",
    "landing.preview.rootCanal": "रूट कैनाल · 36",
    "landing.preview.filling": "फिलिंग · 75",
    "landing.preview.crown": "क्राउन फिटिंग",
    "landing.preview.implant": "इम्प्लांट जाँच",
    "landing.preview.daysLate": "{count} दिन देरी",
    "landing.preview.retainer": "6 माह की रिटेनर जाँच",
    "landing.preview.lastTray": "अगली विज़िट से पहले आख़िरी ट्रे",
    "landing.preview.records": "रिकॉर्ड 5 सप्ताह पहले पूरे हुए",
    "landing.preview.status.due": "देय",
    "landing.preview.status.atRisk": "जोखिम में",
    "landing.preview.status.lost": "संपर्क टूटा",
    "landing.preview.status.waiting": "प्रतीक्षा",
    "landing.preview.whatsapp": "WhatsApp",
    "landing.preview.call": "कॉल",

    "landing.today.title": "हर सुबह पूरे क्लिनिक की एक सूची देखें।",
    "landing.today.body":
      "हर विज़िट के साथ उसका उपचार देखें। सूची से कॉल करें या WhatsApp खोलें और नतीजा दर्ज करें, ताकि पूरी टीम को पता रहे कि मरीज़ से कब संपर्क हुआ था।",
    "landing.today.due": "वे मरीज़ जिनकी अगली विज़िट आज है।",
    "landing.today.overdue": "7 दिन देरी पर जोखिम में, 30 दिन पर संपर्क टूटा। दोनों बदले जा सकते हैं।",
    "landing.today.retention": "डिबॉन्ड के 1, 3, 6, 12 और 24 माह बाद रिटेनर जाँच।",
    "landing.today.aligners": "वे मरीज़ जो अगली विज़िट से पहले अपनी आख़िरी ट्रे पूरी कर लेंगे।",
    "landing.today.waiting": "कंसल्टेशन या रिकॉर्ड पूरे, पर 30 दिन बाद भी शुरू होने की तारीख़ नहीं।",
    "landing.log.label":
      "एक मरीज़ का नमूना संपर्क लॉग, तीन प्रविष्टियाँ: WhatsApp रिमाइंडर, बिना जवाब का कॉल, और वह कॉल जिसमें मरीज़ ने आने की बात कही।",
    "landing.log.title": "संपर्क लॉग",
    "landing.log.e1": "WhatsApp भेजा, रिमाइंडर",
    "landing.log.e2": "कॉल किया, जवाब नहीं मिला",
    "landing.log.e3": "कॉल किया, शुक्रवार को आएँगे",
    "landing.log.t1": "आज, 09:05",
    "landing.log.t2": "कल, 17:40",
    "landing.log.t3": "3 दिन पहले, 11:20",

    "landing.visit.title": "विज़िट दर्ज करें और अगली तारीख़ तय करें।",
    "landing.visit.body":
      "उपचार चुनें और संबंधित दाँत चिह्नित करें। अगली विज़िट के लिए नोट लिखें, जैसे लैब से किस दाँत का क्राउन आने वाला है।",
    "landing.visit.label":
      "दाँत 26 के क्राउन की नमूना विज़िट, दो सप्ताह बाद फिटिंग तय है।",
    "landing.visit.notes": "इम्प्रेशन लैब में भेजा। अगली विज़िट में दाँत 26 पर क्राउन लगाना है।",
    "landing.visit.next": "अगली विज़िट",
    "landing.visit.inWeeks": "{count} सप्ताह में",
    "landing.visit.required": "ज़रूरी",
    "landing.visit.save": "विज़िट सहेजें",

    "landing.case.title": "ब्रेसेस के केस पर आख़िरी रिटेनर जाँच तक नज़र रखें।",
    "landing.case.body":
      "ऑर्थोडॉन्टिक केस में हर विज़िट के साथ उपकरण, वायर या अलाइनर ट्रे दर्ज करें। रिटेनर की जाँच ब्रेसेस हटाने की तारीख़ के अनुसार तय होती है, भले ही मरीज़ का दूसरा उपचार शुरू हो जाए।",
    "landing.case.label":
      "केस की समयरेखा: कंसल्टेशन, रिकॉर्ड, बॉन्डिंग, हर 6 सप्ताह पर एडजस्टमेंट, डिबॉन्ड, फिर 1, 3, 6, 12 और 24 माह पर रिटेनर जाँच।",
    "landing.case.consultation": "कंसल्टेशन",
    "landing.case.records": "रिकॉर्ड",
    "landing.case.bonding": "बॉन्डिंग",
    "landing.case.adjustments": "हर 6 सप्ताह पर एडजस्टमेंट",
    "landing.case.debond": "डिबॉन्ड",
    "landing.case.retainer": "रिटेनर जाँच, माह में",
    "landing.case.s1": "क्लास II डिव 1",
    "landing.case.s2": "ओवरजेट 6 मिमी",
    "landing.case.s3": "मेटल ब्रेस",
    "landing.case.s4": "दाँत 14, 24 निकाले जाएँगे",
    "landing.case.s5": "22 माह की योजना",

    "landing.remind.title": "अंग्रेज़ी, हिंदी और मराठी में रिमाइंडर।",
    "landing.remind.body":
      "बच्चे के लिए संदेश माता-पिता के नंबर पर जाता है। मरीज़ के 18 साल का होते ही वह उसके अपने नंबर पर जाता है। स्टाफ हर संदेश देखता है और एक टैप से भेज देता है।",
    "landing.remind.label": "अंग्रेज़ी, हिंदी और मराठी में नमूना रिमाइंडर संदेश।",

    "landing.practice.title": "चलती प्रैक्टिस के लिए बनाया गया।",
    "landing.practice.fees.title": "फ़ीस और बकाया",
    "landing.practice.fees.body":
      "हर उपचार की तय फ़ीस और भुगतान दर्ज करें। केस के रिकॉर्ड में बकाया राशि देखें।",
    "landing.practice.excel.title": "आपकी Excel शीट",
    "landing.practice.excel.body":
      "मौजूदा मरीज़ों का रिकॉर्ड लाने के लिए .xlsx या .csv फ़ाइल अपलोड करें और कॉलम मिलाएँ।",
    "landing.practice.phone.title": "फ़ोन या डेस्क",
    "landing.practice.phone.body":
      "ऑपरेटरी में फ़ोन से विज़िट दर्ज करें। ऑफ़लाइन की गई प्रविष्टियाँ सिग्नल लौटते ही सिंक हो जाती हैं।",
    "landing.practice.clinic.title": "सिर्फ़ आपका क्लिनिक",
    "landing.practice.clinic.body": "हर क्लिनिक सिर्फ़ अपने मरीज़ देखता है, और रिकॉर्ड सिर्फ़ डॉक्टर हटा सकते हैं।",

    "landing.close.title": "कल की सूची से शुरू करें।",
    "landing.footer.note": "इस पन्ने पर नाम, तारीख़ें और संख्याएँ काल्पनिक हैं।",
  },
  mr: {
    "landing.meta.title": "Dantseva",
    "landing.meta.description":
      "रुग्णाच्या एकाच नोंदीत सर्व दंत उपचार, भेटी आणि पाठपुरावा नोंदवा. Dantseva मधून तुमच्या दंतचिकित्सा क्लिनिकमधील प्रत्येक विभागाच्या केसेस पाहा आणि WhatsApp रिमाइंडर पाठवा.",
    "landing.cta.create": "तुमच्या क्लिनिकचे खाते तयार करा",
    "landing.cta.signIn": "साइन इन करा",
    "landing.headline": "सर्व दंत उपचारांसाठी रुग्णाची एकच नोंद.",
    "landing.lead":
      "एकाच रुग्णाचे रूट कॅनल, क्राउन आणि ब्रेसेसचे उपचार एकत्र नोंदवा. प्रत्येक उपचाराच्या भेटी आणि पाठपुरावा स्वतंत्र ठेवा. आज कोणाची भेट आहे आणि कोणाला फोन करायचा हे फ्रंट डेस्कवर लगेच दिसते.",

    "landing.preview.label":
      "आजची नमुना यादी, पाच गटांत: आज देय, उशीर झालेले, रिटेन्शन तपासणी, संपत येणारे अलाइनर आणि सुरू होण्याची प्रतीक्षा.",
    "landing.preview.title": "आज",
    "landing.group.due": "आज देय",
    "landing.group.overdue": "उशीर झालेले",
    "landing.group.retention": "रिटेन्शन तपासणी",
    "landing.group.aligners": "संपत येणारे अलाइनर",
    "landing.group.waiting": "सुरू होण्याची प्रतीक्षा",
    "landing.preview.adjustment": "ब्रेसेसचे अ‍ॅडजस्टमेंट",
    "landing.preview.rootCanal": "रूट कॅनल · 36",
    "landing.preview.filling": "फिलिंग · 75",
    "landing.preview.crown": "क्राउन फिटिंग",
    "landing.preview.implant": "इम्प्लांट तपासणी",
    "landing.preview.daysLate": "{count} दिवस उशीर",
    "landing.preview.retainer": "6 महिन्यांची रिटेनर तपासणी",
    "landing.preview.lastTray": "पुढच्या भेटीआधीची शेवटची ट्रे",
    "landing.preview.records": "रेकॉर्ड 5 आठवड्यांपूर्वी पूर्ण",
    "landing.preview.status.due": "देय",
    "landing.preview.status.atRisk": "जोखमीत",
    "landing.preview.status.lost": "संपर्क तुटला",
    "landing.preview.status.waiting": "प्रतीक्षा",
    "landing.preview.whatsapp": "WhatsApp",
    "landing.preview.call": "कॉल",

    "landing.today.title": "दररोज सकाळी संपूर्ण क्लिनिकची एकच यादी पाहा.",
    "landing.today.body":
      "प्रत्येक भेट कोणत्या उपचारासाठी आहे ते पाहा. यादीतून कॉल करा किंवा WhatsApp उघडा आणि निकाल नोंदवा. रुग्णाशी कधी संपर्क झाला हे सर्वांना दिसेल.",
    "landing.today.due": "ज्या रुग्णांची पुढची भेट आज आहे.",
    "landing.today.overdue": "7 दिवस उशिरा जोखमीत, 30 दिवसांनी संपर्क तुटला. दोन्ही बदलता येतात.",
    "landing.today.retention": "डिबॉन्डनंतर 1, 3, 6, 12 आणि 24 महिन्यांनी रिटेनर तपासणी.",
    "landing.today.aligners": "जे रुग्ण पुढच्या भेटीआधी शेवटची ट्रे पूर्ण करतील.",
    "landing.today.waiting": "कन्सल्टेशन किंवा रेकॉर्ड पूर्ण, पण 30 दिवसांनंतरही सुरू होण्याची तारीख नाही.",
    "landing.log.label":
      "एका रुग्णाचा नमुना संपर्क लॉग, तीन नोंदी: WhatsApp रिमाइंडर, उत्तर न मिळालेला कॉल, आणि रुग्णाने येण्याचे सांगितलेला कॉल.",
    "landing.log.title": "संपर्क लॉग",
    "landing.log.e1": "WhatsApp पाठवले, रिमाइंडर",
    "landing.log.e2": "कॉल केला, उत्तर नाही",
    "landing.log.e3": "कॉल केला, शुक्रवारी येणार",
    "landing.log.t1": "आज, 09:05",
    "landing.log.t2": "काल, 17:40",
    "landing.log.t3": "3 दिवसांपूर्वी, 11:20",

    "landing.visit.title": "भेट नोंदवा आणि पुढची तारीख ठरवा.",
    "landing.visit.body":
      "उपचार निवडा आणि संबंधित दात चिन्हांकित करा. पुढच्या भेटीसाठी नोंद लिहा, जसे की लॅबमधून कोणत्या दाताचा क्राउन येणार आहे.",
    "landing.visit.label":
      "दात 26 च्या क्राउनसाठी नमुना भेट. दोन आठवड्यांनी फिटिंग ठरले आहे.",
    "landing.visit.notes": "इम्प्रेशन लॅबमध्ये पाठवले. पुढच्या भेटीत दात 26 वर क्राउन बसवायचा आहे.",
    "landing.visit.next": "पुढची भेट",
    "landing.visit.inWeeks": "{count} आठवड्यांत",
    "landing.visit.required": "आवश्यक",
    "landing.visit.save": "भेट जतन करा",

    "landing.case.title": "ब्रेसेसच्या केसचा शेवटच्या रिटेनर तपासणीपर्यंत पाठपुरावा करा.",
    "landing.case.body":
      "ऑर्थोडॉन्टिक केसमध्ये प्रत्येक भेटीसोबत उपकरण, वायर किंवा अलाइनर ट्रे नोंदवा. रुग्णाचा दुसरा उपचार सुरू झाला तरी रिटेनरच्या तपासण्या ब्रेसेस काढल्याच्या तारखेनुसार ठरतात.",
    "landing.case.label":
      "केसची कालरेषा: कन्सल्टेशन, रेकॉर्ड, बॉन्डिंग, दर 6 आठवड्यांनी अ‍ॅडजस्टमेंट, डिबॉन्ड, मग 1, 3, 6, 12 आणि 24 महिन्यांनी रिटेनर तपासणी.",
    "landing.case.consultation": "कन्सल्टेशन",
    "landing.case.records": "रेकॉर्ड",
    "landing.case.bonding": "बॉन्डिंग",
    "landing.case.adjustments": "दर 6 आठवड्यांनी अ‍ॅडजस्टमेंट",
    "landing.case.debond": "डिबॉन्ड",
    "landing.case.retainer": "रिटेनर तपासणी, महिन्यांत",
    "landing.case.s1": "क्लास II डिव 1",
    "landing.case.s2": "ओव्हरजेट 6 मिमी",
    "landing.case.s3": "मेटल ब्रेस",
    "landing.case.s4": "दात 14, 24 काढले जाणार",
    "landing.case.s5": "22 महिन्यांची योजना",

    "landing.remind.title": "इंग्रजी, हिंदी आणि मराठीत रिमाइंडर.",
    "landing.remind.body":
      "लहान मुलासाठी संदेश पालकांच्या क्रमांकावर जातो. रुग्ण 18 वर्षांचा झाला की तो त्याच्या स्वतःच्या क्रमांकावर जातो. स्टाफ प्रत्येक संदेश तपासतो आणि एका टॅपने पाठवतो.",
    "landing.remind.label": "इंग्रजी, हिंदी आणि मराठीतील नमुना रिमाइंडर संदेश.",

    "landing.practice.title": "चालत्या प्रॅक्टिससाठी बनवलेले.",
    "landing.practice.fees.title": "फी आणि बाकी रक्कम",
    "landing.practice.fees.body":
      "प्रत्येक उपचाराची ठरलेली फी आणि भरलेली रक्कम नोंदवा. केसमधील बाकी रक्कम पाहा.",
    "landing.practice.excel.title": "तुमची Excel शीट",
    "landing.practice.excel.body":
      "आधीच्या रुग्णांच्या नोंदी आणण्यासाठी .xlsx किंवा .csv फाइल अपलोड करा आणि कॉलम जुळवा.",
    "landing.practice.phone.title": "फोन किंवा डेस्क",
    "landing.practice.phone.body":
      "ऑपरेटरीमध्ये फोनवरून भेटी नोंदवा. ऑफलाइन केलेल्या नोंदी सिग्नल परत येताच सिंक होतात.",
    "landing.practice.clinic.title": "फक्त तुमचे क्लिनिक",
    "landing.practice.clinic.body": "प्रत्येक क्लिनिक फक्त स्वतःचे रुग्ण पाहते, आणि रेकॉर्ड फक्त डॉक्टर हटवू शकतात.",

    "landing.close.title": "उद्याच्या यादीपासून सुरुवात करा.",
    "landing.footer.note": "या पानावरील नावे, तारखा आणि आकडे काल्पनिक आहेत.",
  },
});

/** Keys whose hi/mr value is intentionally identical to English (brand names, units). */
export const untranslated: string[] = ["landing.meta.title", "landing.preview.whatsapp"];
