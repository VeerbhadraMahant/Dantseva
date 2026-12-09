import { defineArea } from "../define";

// Area: public landing page (app/page.tsx). Keys are prefixed "landing.".
// See docs/I18N.md and lib/i18n/GLOSSARY.md. hi and mr are drafts awaiting native-speaker review.
export const landing = defineArea({
  en: {
    "landing.meta.title": "Dantseva",
    "landing.meta.description":
      "The recall list for orthodontic practices: braces and aligner cases, next visits, and WhatsApp reminders.",
    "landing.cta.create": "Create your clinic account",
    "landing.cta.signIn": "Sign in",
    "landing.headline": "Every brace, every aligner, every next visit.",
    "landing.lead":
      "The recall list for orthodontic practices. Dantseva books the next visit for every braces and aligner patient, and each morning shows your front desk who is due, who is late and who has gone quiet.",

    "landing.preview.label":
      "Sample Today list in five groups: due today, overdue, retention checks, aligners running out and waiting to start.",
    "landing.preview.title": "Today",
    "landing.group.due": "Due today",
    "landing.group.overdue": "Overdue",
    "landing.group.retention": "Retention checks",
    "landing.group.aligners": "Aligners running out",
    "landing.group.waiting": "Waiting to start",
    "landing.preview.adjustment": "Adjustment",
    "landing.preview.alignerCheck": "Aligner check",
    "landing.preview.tray": "Tray {n} of {total}",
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

    "landing.today.title": "One list your front desk works from every morning.",
    "landing.today.body":
      "Dantseva sorts every open case into five groups, oldest first. Tap WhatsApp or Call on any row, and the attempt goes into the patient's contact log.",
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

    "landing.visit.title": "Log an adjustment faster than a spreadsheet row.",
    "landing.visit.body":
      "Pick wires from your own list, note elastics and the tray reached, and rate hygiene. The next visit is filled in from the case's recall interval, and an active case cannot be saved without one.",
    "landing.visit.label":
      "Sample visit form: upper and lower wire, elastics, brackets rebonded, oral hygiene rated good, and a required next visit date six weeks away.",
    "landing.visit.upperWire": "Upper wire",
    "landing.visit.lowerWire": "Lower wire",
    "landing.visit.elasticsValue": "Class II 3/16 medium, both sides",
    "landing.visit.elastics": "Elastics",
    "landing.visit.rebonded": "Brackets rebonded",
    "landing.visit.hygiene": "Oral hygiene",
    "landing.visit.good": "Good",
    "landing.visit.fair": "Fair",
    "landing.visit.poor": "Poor",
    "landing.visit.next": "Next visit",
    "landing.visit.inWeeks": "in {count} weeks",
    "landing.visit.required": "Required",
    "landing.visit.save": "Save visit",

    "landing.case.title": "One case, from first consultation to the last retainer check.",
    "landing.case.body":
      "Every case keeps its phase, appliance, wire or tray and start date. Retention checks are booked from the debond date, so finished patients are followed up too.",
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
      "Record the agreed fee and every payment. The balance shows on the case and on the Today list.",
    "landing.practice.excel.title": "Your Excel sheet",
    "landing.practice.excel.body":
      "Upload .xlsx or .csv, match your columns, and bring in every patient and current case at once.",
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
      "ऑर्थोडॉन्टिक प्रैक्टिस के लिए रीकॉल सूची: ब्रेस और अलाइनर केस, अगली विज़िट और WhatsApp रिमाइंडर।",
    "landing.cta.create": "अपने क्लिनिक का खाता बनाएँ",
    "landing.cta.signIn": "साइन इन करें",
    "landing.headline": "हर ब्रेस, हर अलाइनर, हर अगली विज़िट।",
    "landing.lead":
      "ऑर्थोडॉन्टिक प्रैक्टिस के लिए रीकॉल सूची। Dantseva ब्रेस और अलाइनर के हर मरीज़ की अगली विज़िट तय रखता है, और हर सुबह आपके फ्रंट डेस्क को दिखाता है कि किसकी विज़िट है, कौन छूट गया है और किसका संपर्क टूट गया है।",

    "landing.preview.label":
      "आज की नमूना सूची, पाँच समूहों में: आज देय, विलंबित, रिटेंशन जाँच, खत्म होते अलाइनर और शुरू होने की प्रतीक्षा।",
    "landing.preview.title": "आज",
    "landing.group.due": "आज देय",
    "landing.group.overdue": "विलंबित",
    "landing.group.retention": "रिटेंशन जाँच",
    "landing.group.aligners": "खत्म होते अलाइनर",
    "landing.group.waiting": "शुरू होने की प्रतीक्षा",
    "landing.preview.adjustment": "एडजस्टमेंट",
    "landing.preview.alignerCheck": "अलाइनर जाँच",
    "landing.preview.tray": "ट्रे {n}/{total}",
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

    "landing.today.title": "एक सूची, जिससे आपका फ्रंट डेस्क हर सुबह काम करता है।",
    "landing.today.body":
      "Dantseva हर खुले केस को पाँच समूहों में बाँटता है, सबसे पुराना पहले। किसी भी पंक्ति में WhatsApp या कॉल दबाएँ, और वह कोशिश मरीज़ के संपर्क लॉग में दर्ज हो जाती है।",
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

    "landing.visit.title": "स्प्रेडशीट की पंक्ति से तेज़ विज़िट दर्ज करें।",
    "landing.visit.body":
      "अपनी सूची से वायर चुनें, इलास्टिक और पहुँची हुई ट्रे लिखें, और स्वच्छता को दर्जा दें। अगली विज़िट केस के रीकॉल अंतराल से भर जाती है, और सक्रिय केस बिना अगली विज़िट के सहेजा नहीं जा सकता।",
    "landing.visit.label":
      "नमूना विज़िट फ़ॉर्म: ऊपरी और निचला वायर, इलास्टिक, दोबारा लगाए गए ब्रैकेट, मौखिक स्वच्छता अच्छी, और छह सप्ताह बाद की अनिवार्य अगली विज़िट।",
    "landing.visit.upperWire": "ऊपरी वायर",
    "landing.visit.lowerWire": "निचला वायर",
    "landing.visit.elasticsValue": "क्लास II 3/16 मीडियम, दोनों तरफ़",
    "landing.visit.elastics": "इलास्टिक",
    "landing.visit.rebonded": "दोबारा लगाए ब्रैकेट",
    "landing.visit.hygiene": "मौखिक स्वच्छता",
    "landing.visit.good": "अच्छी",
    "landing.visit.fair": "ठीक-ठाक",
    "landing.visit.poor": "कमज़ोर",
    "landing.visit.next": "अगली विज़िट",
    "landing.visit.inWeeks": "{count} सप्ताह में",
    "landing.visit.required": "ज़रूरी",
    "landing.visit.save": "विज़िट सहेजें",

    "landing.case.title": "एक केस, पहली कंसल्टेशन से आख़िरी रिटेनर जाँच तक।",
    "landing.case.body":
      "हर केस में उसका चरण, उपकरण, वायर या ट्रे और शुरुआत की तारीख़ दर्ज रहती है। रिटेंशन जाँच डिबॉन्ड की तारीख़ से तय होती है, इसलिए इलाज पूरा कर चुके मरीज़ों का भी फ़ॉलो-अप होता है।",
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
      "तय फ़ीस और हर भुगतान दर्ज करें। बकाया राशि केस पर और आज की सूची में दिखती है।",
    "landing.practice.excel.title": "आपकी Excel शीट",
    "landing.practice.excel.body":
      ".xlsx या .csv अपलोड करें, अपने कॉलम मिलाएँ, और हर मरीज़ व मौजूदा केस एक साथ ले आएँ।",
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
      "ऑर्थोडॉन्टिक प्रॅक्टिससाठी रिकॉल यादी: ब्रेस आणि अलाइनर केसेस, पुढच्या भेटी आणि WhatsApp रिमाइंडर.",
    "landing.cta.create": "तुमच्या क्लिनिकचे खाते तयार करा",
    "landing.cta.signIn": "साइन इन करा",
    "landing.headline": "प्रत्येक ब्रेस, प्रत्येक अलाइनर, प्रत्येक पुढची भेट.",
    "landing.lead":
      "ऑर्थोडॉन्टिक प्रॅक्टिससाठी रिकॉल यादी. Dantseva ब्रेस आणि अलाइनरच्या प्रत्येक रुग्णाची पुढची भेट ठरवून ठेवते, आणि दररोज सकाळी तुमच्या फ्रंट डेस्कला दाखवते की कोणाची भेट आहे, कोण चुकले आहे आणि कोणाशी संपर्क तुटला आहे.",

    "landing.preview.label":
      "आजची नमुना यादी, पाच गटांत: आज देय, उशीर झालेले, रिटेन्शन तपासणी, संपत येणारे अलाइनर आणि सुरू होण्याची प्रतीक्षा.",
    "landing.preview.title": "आज",
    "landing.group.due": "आज देय",
    "landing.group.overdue": "उशीर झालेले",
    "landing.group.retention": "रिटेन्शन तपासणी",
    "landing.group.aligners": "संपत येणारे अलाइनर",
    "landing.group.waiting": "सुरू होण्याची प्रतीक्षा",
    "landing.preview.adjustment": "अ‍ॅडजस्टमेंट",
    "landing.preview.alignerCheck": "अलाइनर तपासणी",
    "landing.preview.tray": "ट्रे {n}/{total}",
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

    "landing.today.title": "एक यादी, जिच्यावरून तुमचा फ्रंट डेस्क रोज सकाळी काम करतो.",
    "landing.today.body":
      "Dantseva प्रत्येक खुला केस पाच गटांत मांडते, सर्वात जुना आधी. कोणत्याही ओळीवर WhatsApp किंवा कॉल दाबा, आणि तो प्रयत्न रुग्णाच्या संपर्क लॉगमध्ये नोंदला जातो.",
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

    "landing.visit.title": "स्प्रेडशीटच्या ओळीपेक्षा वेगाने भेट नोंदवा.",
    "landing.visit.body":
      "तुमच्या यादीतून वायर निवडा, इलास्टिक आणि गाठलेली ट्रे नोंदवा, आणि स्वच्छतेला श्रेणी द्या. पुढची भेट केसच्या रिकॉल अंतरावरून भरली जाते, आणि सक्रिय केस पुढच्या भेटीशिवाय जतन करता येत नाही.",
    "landing.visit.label":
      "नमुना भेट फॉर्म: वरची आणि खालची वायर, इलास्टिक, पुन्हा बसवलेले ब्रॅकेट, तोंडाची स्वच्छता चांगली, आणि सहा आठवड्यांनंतरची आवश्यक पुढची भेट.",
    "landing.visit.upperWire": "वरची वायर",
    "landing.visit.lowerWire": "खालची वायर",
    "landing.visit.elasticsValue": "क्लास II 3/16 मीडियम, दोन्ही बाजूंना",
    "landing.visit.elastics": "इलास्टिक",
    "landing.visit.rebonded": "पुन्हा बसवलेले ब्रॅकेट",
    "landing.visit.hygiene": "तोंडाची स्वच्छता",
    "landing.visit.good": "चांगली",
    "landing.visit.fair": "बरी",
    "landing.visit.poor": "कमकुवत",
    "landing.visit.next": "पुढची भेट",
    "landing.visit.inWeeks": "{count} आठवड्यांत",
    "landing.visit.required": "आवश्यक",
    "landing.visit.save": "भेट जतन करा",

    "landing.case.title": "एक केस, पहिल्या कन्सल्टेशनपासून शेवटच्या रिटेनर तपासणीपर्यंत.",
    "landing.case.body":
      "प्रत्येक केसमध्ये त्याचा टप्पा, उपकरण, वायर किंवा ट्रे आणि सुरुवातीची तारीख नोंदलेली असते. रिटेन्शन तपासण्या डिबॉन्डच्या तारखेपासून ठरतात, म्हणून उपचार संपलेल्या रुग्णांचाही पाठपुरावा होतो.",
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
      "ठरलेली फी आणि प्रत्येक भरणा नोंदवा. बाकी रक्कम केसवर आणि आजच्या यादीत दिसते.",
    "landing.practice.excel.title": "तुमची Excel शीट",
    "landing.practice.excel.body":
      ".xlsx किंवा .csv अपलोड करा, तुमचे कॉलम जुळवा, आणि प्रत्येक रुग्ण व सध्याचा केस एकदम आणा.",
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
