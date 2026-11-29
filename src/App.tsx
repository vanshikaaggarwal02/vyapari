import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight, AudioLines, Bell, CalendarDays, Check, ChevronDown,
  ChevronRight, CircleDollarSign, Clock3, Home, ListChecks, MapPin,
  Mic, Phone, Plus, RotateCcw, Search, Send, Settings, ShoppingBag, Copy,
  Sparkles, Users, Volume2, X,
} from 'lucide-react'

type Customer = { id: string; name: string; phone: string; area: string }
type Job = { id: string; customer: string; service: string; description: string; location: string; status: string; appointment: string | null; amount: number; paid: number; pending: number }
type Followup = { id: string; customer: string; message: string; due: string; done: boolean }
type Snapshot = { business: { name: string; owner: string; category: string; location: string; language: string }; customers: Customer[]; jobs: Job[]; followups: Followup[]; summary: { today: number; active: number; pending: number; completed: number } }
type Action = { intent: string; customer_name?: string; service?: string; amount?: number | null; job_id?: string; summary?: string; source?: string; requires_confirmation?: boolean }
type Tab = 'home' | 'jobs' | 'customers' | 'discover'
type Language = 'en' | 'hi' | 'bn' | 'kn'

const copy = {
  en: {
    home: 'Today', jobs: 'My jobs', customers: 'Customers', servicePage: 'Service page',
    addCustomer: 'Add customer', newCustomer: 'A new customer', addNewCustomer: 'Add someone new',
    resetBusinessData: 'Reset business data', businessOwner: 'Business owner', businessWorkspace: 'Business workspace',
    businessByVoice: 'YOUR BUSINESS, BY VOICE', tellMe: 'Tell me what needs doing.', jobsCustomersPayments: 'Jobs, customers, payments. Just say it in your own words.',
    wispr: 'Speak with Wispr Flow', dayAtGlance: 'YOUR DAY AT A GLANCE', overview: 'A little overview', today: 'Today', activeJobs: 'Active jobs', toCollect: 'To collect', lookingGood: 'Looking good so far', viewWork: 'View your work',
    businessFeed: 'YOUR BUSINESS FEED', littleThings: 'The little things, handled.', seeAll: 'See all', upNext: 'UP NEXT', visit: 'visit', visits: 'visits', clearDay: 'A clear day', appointmentsToday: 'Your appointments for today', noAppointments: 'No appointments on the calendar today.', schedule: 'See your schedule', workshop: 'IN THE WORKSHOP', inMotion: 'in motion', progress: 'A little progress, one job at a time.', manageJobs: 'Manage your jobs', moneyToCollect: 'MONEY TO COLLECT', stillWithCustomers: 'Still with your customers. A gentle follow-up can help.', askPayments: 'Ask about payments', reminders: 'LITTLE REMINDERS', kindNudge: 'A kind nudge?', waitingToHear: 'These customers are waiting to hear from you.', askReminders: 'Ask about reminders',
    newCustomerCalled: 'A new customer just called?', tellVyapariOrAdd: 'Tell Vyapari, or add their request to your list.', addEnquiry: 'Add an enquiry',
    workAllInOne: 'YOUR WORK, ALL IN ONE PLACE', jobsVisits: 'Jobs & visits', simpleList: 'A simple list, so nothing slips through.', tellVyapari: 'Tell Vyapari', findCustomerOrJob: 'Find a customer or job', jobsCount: 'jobs', recordPayment: 'Record payment', confirmVisit: 'Confirm visit', startWork: 'Start work', markComplete: 'Mark complete', paid: 'Paid', due: 'due',
    peopleTrust: 'PEOPLE WHO TRUST YOUR WORK', yourCustomers: 'Your customers', serviceHistory: 'Their service history, easy to find.', searchCustomers: 'Search customers', services: 'services', service: 'service', phoneMissing: 'Phone not added', allSettled: 'All settled',
    localService: 'LOCAL SERVICE, MADE SIMPLE', ownerView: 'Owner view', fixGo: 'FIX & GO · INDIRANAGAR', goodWork: 'Good work starts with a hello.', tellUsFixing: 'Tell us what needs fixing. We’ll get back to you to find a time that works.', phoneRepair: 'Phone repair', laptopHelp: 'Laptop help', batteryReplacement: 'Battery replacement', screenRepair: 'Screen repair', otherService: 'Other service', accessories: 'Accessories', chooseLanguage: 'Choose language', requestSent: 'REQUEST SENT', thanks: 'Thanks', requestWithTeam: 'Your request is with Fix & Go. The team will call you shortly to confirm a time.', sendAnother: 'Send another request', newServiceRequest: 'NEW SERVICE REQUEST', whatHelp: 'What can we help with?', readForm: 'Read this form', yourName: 'Your name', phoneNumber: 'Phone number', callBack: 'So we can call you back', whatNeed: 'What do you need?', tellMore: 'Tell us a little more', describePlaceholder: 'Speak or type your message here… use Wispr Flow', whenWorks: 'When works for you?', optional: '(optional)', sendRequest: 'Send service request', privacyNote: 'No account needed. Just your details so the shop can follow up.',
    askVyapari: 'Ask Vyapari', wisprHint: 'Use Wispr Flow to dictate into this field', typeOrDictate: 'Type or dictate with Wispr Flow…', sendToVyapari: 'Send to Vyapari',
    paymentReceived: 'PAYMENT RECEIVED', recordPaymentTitle: 'Record a payment', outstanding: 'Outstanding', amountReceived: 'Amount received', confirmPayment: 'Confirm payment received', saving: 'Saving…',
    addSomeone: 'ADD SOMEONE NEW', keepSimple: 'Keep it simple. You can add service details later.', name: 'Name', area: 'Area', addCustomerButton: 'Add customer',
    doubleCheck: 'JUST TO DOUBLE-CHECK', goAhead: 'Should I go ahead?', understood: 'I understood', customer: 'Customer', payment: 'Payment received', reviewUnderstanding: 'Vyapari’s understanding · please review', understoodClaude: 'Understood by Claude', yesGo: 'Yes, go ahead', working: 'Working…', change: 'No, let me change that', cancel: 'Cancel', close: 'Close', resetNotice: 'Business data restored.',
    micReady: 'Wispr Flow is ready. Start dictation and your words will appear here.', readAloudUnsupported: 'Read aloud is not supported in this browser.', errorTryAgain: 'Something went wrong. Please try again.', noPhoneDue: 'No payment due.', greeting: 'Good morning', sidebarTipHeading: 'One less thing to remember', sidebarTipBody: 'Ask Vyapari to keep track of a customer, job, or payment.', sidebarTipAction: 'Try saying it', ownerRole: 'Business owner', resetShort: 'Reset data', loadDemoData: 'Load sample data', demoDataDescription: 'Explore the feed with fictional customers, jobs, payments, and follow-ups.', demoDataLoaded: 'Sample records added to this business.',
    ownerLoginTitle: 'Sign in to your business', accessCode: 'Email address', accessCodePlaceholder: 'you@yourbusiness.com', continueToBusiness: 'Sign in', invalidAccessCode: 'Email or password is incorrect. Try again.', publicEnquiryLink: 'Book a service as a customer', signOut: 'Sign out', locationLandmark: 'Service address or nearby landmark', locationPlaceholder: 'Street, area, and a nearby landmark', openMap: 'Open in Google Maps', copyLocation: 'Copy location',
  },
  hi: {
    home: 'आज का काम', jobs: 'काम का हिसाब', customers: 'मेरे ग्राहक', servicePage: 'सेवा पेज',
    addCustomer: 'नया ग्राहक जोड़ें', newCustomer: 'नया ग्राहक', addNewCustomer: 'नया ग्राहक जोड़ें',
    resetBusinessData: 'व्यवसाय का डेटा रीसेट करें', businessOwner: 'व्यवसाय के मालिक', businessWorkspace: 'व्यवसाय',
    businessByVoice: 'आपका कारोबार, आपकी आवाज़', tellMe: 'बताइए, क्या काम है?', jobsCustomersPayments: 'काम, ग्राहक, पैसे — अपने शब्दों में बताइए।',
    wispr: 'Wispr Flow से बोलें', dayAtGlance: 'आज का हाल', overview: 'आज का हाल', today: 'आज', activeJobs: 'चलते काम', toCollect: 'लेने हैं', lookingGood: 'अभी सब ठीक लग रहा है', viewWork: 'अपना काम देखें',
    businessFeed: 'आपके कारोबार की खबर', littleThings: 'छोटे काम, अब आसान।', seeAll: 'सब देखें', upNext: 'आने वाली बुकिंग', visit: 'बुकिंग', visits: 'बुकिंग', clearDay: 'आज कोई बुकिंग नहीं', appointmentsToday: 'आज की बुकिंग', noAppointments: 'आज कोई बुकिंग नहीं है।', schedule: 'अपना शेड्यूल देखें', workshop: 'चलते काम', inMotion: 'काम जारी', progress: 'हर दिन थोड़ा काम आगे बढ़े।', manageJobs: 'अपने काम देखें', moneyToCollect: 'पैसों का हिसाब', stillWithCustomers: 'कुछ पैसे आने बाकी हैं। एक प्यारा रिमाइंडर भेजें।', askPayments: 'पैसों के बारे में पूछें', reminders: 'जिनसे बात करनी है', kindNudge: 'एक प्यारा सा याद दिलाएँ?', waitingToHear: 'इन ग्राहकों को आपके जवाब का इंतज़ार है।', askReminders: 'रिमाइंडर देखें',
    newCustomerCalled: 'नए ग्राहक का फोन आया?', tellVyapariOrAdd: 'Vyapari को बताएँ या उनकी रिक्वेस्ट सूची में जोड़ें।', addEnquiry: 'रिक्वेस्ट जोड़ें',
    workAllInOne: 'आपके सारे काम एक जगह', jobsVisits: 'काम और बुकिंग', simpleList: 'एक आसान सूची, ताकि कुछ छूटे नहीं।', tellVyapari: 'Vyapari को बताएँ', findCustomerOrJob: 'ग्राहक या काम खोजें', jobsCount: 'काम', recordPayment: 'पेमेंट दर्ज करें', confirmVisit: 'बुकिंग पक्की करें', startWork: 'काम शुरू करें', markComplete: 'काम पूरा करें', paid: 'पैसे मिल गए', due: 'बाकी',
    peopleTrust: 'आपके ग्राहक', yourCustomers: 'मेरे ग्राहक', serviceHistory: 'उनके काम की जानकारी यहाँ देखें।', searchCustomers: 'ग्राहक खोजें', services: 'काम', service: 'काम', phoneMissing: 'फोन नंबर नहीं जोड़ा', allSettled: 'सारा हिसाब पूरा',
    localService: 'आपकी स्थानीय सेवा', ownerView: 'मालिक का पेज', fixGo: 'FIX & GO · इंदिरानगर', goodWork: 'अच्छा काम एक नमस्ते से शुरू होता है।', tellUsFixing: 'क्या ठीक करवाना है? समय तय करने के लिए हम आपसे बात करेंगे।', phoneRepair: 'फोन रिपेयर', laptopHelp: 'लैपटॉप रिपेयर', batteryReplacement: 'बैटरी बदलना', screenRepair: 'स्क्रीन रिपेयर', otherService: 'दूसरी सेवा', accessories: 'एक्सेसरीज़', chooseLanguage: 'भाषा चुनें', requestSent: 'रिक्वेस्ट भेज दी', thanks: 'धन्यवाद', requestWithTeam: 'आपकी रिक्वेस्ट Fix & Go को मिल गई। समय पक्का करने के लिए टीम आपको कॉल करेगी।', sendAnother: 'एक और रिक्वेस्ट भेजें', newServiceRequest: 'नई सेवा रिक्वेस्ट', whatHelp: 'क्या काम है?', readForm: 'यह फ़ॉर्म सुनें', yourName: 'आपका नाम', phoneNumber: 'फोन नंबर', callBack: 'ताकि हम आपको कॉल कर सकें', whatNeed: 'क्या ठीक करवाना है?', tellMore: 'थोड़ा और बताएँ', describePlaceholder: 'Wispr Flow से बोलें या यहाँ लिखें…', whenWorks: 'आपके लिए कब ठीक रहेगा?', optional: '(ज़रूरी नहीं)', sendRequest: 'सेवा रिक्वेस्ट भेजें', privacyNote: 'अकाउंट की ज़रूरत नहीं। दुकान आपसे बात करने के लिए इन जानकारी का उपयोग करेगी।',
    askVyapari: 'Vyapari से पूछें', wisprHint: 'Wispr Flow से बोलकर यहाँ लिखें', typeOrDictate: 'यहाँ लिखें या Wispr Flow से बोलें…', sendToVyapari: 'Vyapari को भेजें',
    paymentReceived: 'पेमेंट मिल गया', recordPaymentTitle: 'पेमेंट दर्ज करें', outstanding: 'बाकी रकम', amountReceived: 'मिली हुई रकम', confirmPayment: 'पेमेंट मिलने की पुष्टि करें', saving: 'सेव हो रहा है…',
    addSomeone: 'नया ग्राहक', keepSimple: 'अभी नाम जोड़ें। काम की जानकारी बाद में जोड़ सकते हैं।', name: 'नाम', area: 'इलाका', addCustomerButton: 'ग्राहक जोड़ें',
    doubleCheck: 'एक बार देख लें', goAhead: 'क्या मैं आगे बढ़ूँ?', understood: 'मैंने यह समझा', customer: 'ग्राहक', payment: 'मिली हुई पेमेंट', reviewUnderstanding: 'Vyapari ने यह समझा · कृपया जाँचें', understoodClaude: 'Claude ने समझा', yesGo: 'हाँ, आगे बढ़ें', working: 'काम हो रहा है…', change: 'नहीं, मुझे बदलना है', cancel: 'रद्द करें', close: 'बंद करें', resetNotice: 'व्यवसाय का डेटा बहाल हुआ।',
    micReady: 'Wispr Flow तैयार है। बोलना शुरू करें, आपके शब्द यहाँ दिखेंगे।', readAloudUnsupported: 'इस ब्राउज़र में सुनाने की सुविधा नहीं है।', errorTryAgain: 'कुछ गड़बड़ हुई। फिर से कोशिश करें।', noPhoneDue: 'कोई पेमेंट बाकी नहीं।', greeting: 'नमस्ते', sidebarTipHeading: 'एक काम और आसान', sidebarTipBody: 'ग्राहक, काम या पेमेंट की जानकारी Vyapari को बताएँ।', sidebarTipAction: 'बोलकर बताएँ', ownerRole: 'व्यवसाय के मालिक', resetShort: 'डेटा रीसेट करें', loadDemoData: 'नमूना डेटा जोड़ें', demoDataDescription: 'नकली ग्राहकों, काम, पेमेंट और रिमाइंडर के साथ ऐप देखें।', demoDataLoaded: 'नमूना रिकॉर्ड इस व्यवसाय में जोड़ दिए गए।',
    ownerLoginTitle: 'अपने बिज़नेस में साइन इन करें', accessCode: 'ईमेल पता', accessCodePlaceholder: 'you@yourbusiness.com', continueToBusiness: 'साइन इन करें', invalidAccessCode: 'ईमेल या पासवर्ड सही नहीं है। फिर से कोशिश करें।', publicEnquiryLink: 'ग्राहक के रूप में सेवा बुक करें', signOut: 'साइन आउट', locationLandmark: 'सेवा का पता या पास की मशहूर जगह', locationPlaceholder: 'गली, इलाका और पास की कोई मशहूर जगह', openMap: 'Google Maps में खोलें', copyLocation: 'पता कॉपी करें',
  },
  bn: {
    home: 'আজকের কাজ', jobs: 'কাজের হিসাব', customers: 'আমার কাস্টমার', servicePage: 'সার্ভিস পেজ',
    addCustomer: 'নতুন কাস্টমার যোগ করুন', newCustomer: 'নতুন কাস্টমার', addNewCustomer: 'নতুন কাস্টমার যোগ করুন',
    resetBusinessData: 'ব্যবসার তথ্য রিসেট করুন', businessOwner: 'ব্যবসার মালিক', businessWorkspace: 'ব্যবসা',
    businessByVoice: 'আপনার ব্যবসা, আপনার কথায়', tellMe: 'বলুন, কী কাজ করতে হবে?', jobsCustomersPayments: 'কাজ, কাস্টমার, পেমেন্ট — নিজের ভাষায় বলুন।',
    wispr: 'Wispr Flow-এ বলুন', dayAtGlance: 'আজকের অবস্থা', overview: 'আজকের অবস্থা', today: 'আজ', activeJobs: 'চলতি কাজ', toCollect: 'পাওনা', lookingGood: 'এখন সব ঠিকঠাক চলছে', viewWork: 'কাজ দেখুন',
    businessFeed: 'আপনার ব্যবসার খবর', littleThings: 'ছোট কাজ, এখন সহজ।', seeAll: 'সব দেখুন', upNext: 'আসন্ন বুকিং', visit: 'বুকিং', visits: 'বুকিং', clearDay: 'আজ কোনো বুকিং নেই', appointmentsToday: 'আজকের বুকিং', noAppointments: 'আজ ক্যালেন্ডারে কোনো বুকিং নেই।', schedule: 'সময়সূচি দেখুন', workshop: 'চলতি কাজ', inMotion: 'কাজ চলছে', progress: 'প্রতিদিন কাজ একটু একটু করে এগোয়।', manageJobs: 'কাজ সামলান', moneyToCollect: 'পাওনার হিসাব', stillWithCustomers: 'কিছু টাকা পাওনা আছে। মনে করিয়ে দিতে পারেন।', askPayments: 'পাওনা সম্পর্কে জিজ্ঞেস করুন', reminders: 'যাদের সঙ্গে কথা বলতে হবে', kindNudge: 'একটা মিষ্টি মনে করিয়ে দেওয়া?', waitingToHear: 'এই কাস্টমাররা আপনার উত্তরের অপেক্ষায় আছেন।', askReminders: 'রিমাইন্ডার দেখুন',
    newCustomerCalled: 'নতুন কাস্টমারের ফোন এসেছে?', tellVyapariOrAdd: 'Vyapari-কে বলুন বা অনুরোধটি তালিকায় যোগ করুন।', addEnquiry: 'অনুরোধ যোগ করুন',
    workAllInOne: 'আপনার সব কাজ এক জায়গায়', jobsVisits: 'কাজ ও ভিজিট', simpleList: 'সহজ তালিকা, যাতে কিছু বাদ না যায়।', tellVyapari: 'Vyapari-কে বলুন', findCustomerOrJob: 'কাস্টমার বা কাজ খুঁজুন', jobsCount: 'টি কাজ', recordPayment: 'পেমেন্ট লিখুন', confirmVisit: 'বুকিং নিশ্চিত করুন', startWork: 'কাজ শুরু করুন', markComplete: 'কাজ শেষ করুন', paid: 'পেমেন্ট হয়েছে', due: 'বাকি',
    peopleTrust: 'আপনার কাস্টমাররা', yourCustomers: 'আমার কাস্টমার', serviceHistory: 'তাঁদের কাজের তথ্য এখানে দেখুন।', searchCustomers: 'কাস্টমার খুঁজুন', services: 'টি কাজ', service: 'টি কাজ', phoneMissing: 'ফোন নম্বর যোগ করা নেই', allSettled: 'সব মিটে গেছে',
    localService: 'স্থানীয় পরিষেবা', ownerView: 'মালিকের পেজ', fixGo: 'FIX & GO · ইন্দিরানগর', goodWork: 'ভালো কাজ শুরু হয় একটি নমস্কার দিয়ে।', tellUsFixing: 'কী ঠিক করাতে চান? সময় ঠিক করতে আমরা যোগাযোগ করব।', phoneRepair: 'ফোন মেরামত', laptopHelp: 'ল্যাপটপ মেরামত', batteryReplacement: 'ব্যাটারি বদল', screenRepair: 'স্ক্রিন মেরামত', otherService: 'অন্য পরিষেবা', accessories: 'অ্যাক্সেসরিজ', chooseLanguage: 'ভাষা বেছে নিন', requestSent: 'অনুরোধ পাঠানো হয়েছে', thanks: 'ধন্যবাদ', requestWithTeam: 'আপনার অনুরোধ Fix & Go পেয়েছে। সময় নিশ্চিত করতে টিম আপনাকে ফোন করবে।', sendAnother: 'আরেকটি অনুরোধ পাঠান', newServiceRequest: 'নতুন পরিষেবার অনুরোধ', whatHelp: 'কীভাবে সাহায্য করতে পারি?', readForm: 'ফর্মটি পড়ে শোনান', yourName: 'আপনার নাম', phoneNumber: 'ফোন নম্বর', callBack: 'যাতে আমরা আপনাকে ফোন করতে পারি', whatNeed: 'কী দরকার?', tellMore: 'আরও একটু বলুন', describePlaceholder: 'Wispr Flow-এ বলুন বা এখানে লিখুন…', whenWorks: 'আপনার কখন সুবিধা?', optional: '(ঐচ্ছিক)', sendRequest: 'পরিষেবার অনুরোধ পাঠান', privacyNote: 'অ্যাকাউন্ট লাগবে না। যোগাযোগের জন্য দোকান এই তথ্য ব্যবহার করবে।',
    askVyapari: 'Vyapari-কে জিজ্ঞেস করুন', wisprHint: 'Wispr Flow-এ বলে এখানে লিখুন', typeOrDictate: 'লিখুন বা Wispr Flow-এ বলুন…', sendToVyapari: 'Vyapari-কে পাঠান',
    paymentReceived: 'পেমেন্ট পাওয়া গেছে', recordPaymentTitle: 'পেমেন্ট লিখুন', outstanding: 'বাকি টাকা', amountReceived: 'পাওয়া টাকার পরিমাণ', confirmPayment: 'পেমেন্ট পাওয়া নিশ্চিত করুন', saving: 'সেভ হচ্ছে…',
    addSomeone: 'নতুন কাস্টমার', keepSimple: 'এখন নাম যোগ করুন। কাজের তথ্য পরে যোগ করতে পারবেন।', name: 'নাম', area: 'এলাকা', addCustomerButton: 'কাস্টমার যোগ করুন',
    doubleCheck: 'একবার দেখে নিন', goAhead: 'আমি কি এগোব?', understood: 'আমি যা বুঝেছি', customer: 'কাস্টমার', payment: 'পাওয়া পেমেন্ট', reviewUnderstanding: 'Vyapari যা বুঝেছে · দেখে নিন', understoodClaude: 'Claude বুঝেছে', yesGo: 'হ্যাঁ, এগোন', working: 'কাজ হচ্ছে…', change: 'না, বদলাতে চাই', cancel: 'বাতিল', close: 'বন্ধ করুন', resetNotice: 'ব্যবসার তথ্য ফিরিয়ে আনা হয়েছে।',
    micReady: 'Wispr Flow তৈরি। বলা শুরু করুন, আপনার কথা এখানে দেখা যাবে।', readAloudUnsupported: 'এই ব্রাউজারে পড়ে শোনানোর সুবিধা নেই।', errorTryAgain: 'কোনো সমস্যা হয়েছে। আবার চেষ্টা করুন।', noPhoneDue: 'কোনো পেমেন্ট বাকি নেই।', greeting: 'নমস্কার', sidebarTipHeading: 'একটি কাজ কম মনে রাখুন', sidebarTipBody: 'কাস্টমার, কাজ বা পেমেন্টের কথা Vyapari-কে বলুন।', sidebarTipAction: 'বলে দিন', ownerRole: 'ব্যবসার মালিক', resetShort: 'তথ্য রিসেট', loadDemoData: 'নমুনা ডেটা যোগ করুন', demoDataDescription: 'নমুনা গ্রাহক, কাজ, পেমেন্ট ও ফলো-আপ দিয়ে অ্যাপটি দেখুন।', demoDataLoaded: 'এই ব্যবসায় নমুনা রেকর্ড যোগ হয়েছে।',
    ownerLoginTitle: 'আপনার ব্যবসায় সাইন ইন করুন', accessCode: 'ইমেল ঠিকানা', accessCodePlaceholder: 'you@yourbusiness.com', continueToBusiness: 'সাইন ইন করুন', invalidAccessCode: 'ইমেল বা পাসওয়ার্ড ভুল। আবার চেষ্টা করুন।', publicEnquiryLink: 'গ্রাহক হিসেবে পরিষেবা বুক করুন', signOut: 'সাইন আউট', locationLandmark: 'কাজের ঠিকানা বা কাছের পরিচিত জায়গা', locationPlaceholder: 'রাস্তা, এলাকা ও কাছের পরিচিত জায়গা', openMap: 'Google Maps-এ খুলুন', copyLocation: 'ঠিকানা কপি করুন',
  },
  kn: {
    home: 'ಇಂದಿನ ಕೆಲಸ', jobs: 'ಕೆಲಸದ ಲೆಕ್ಕ', customers: 'ನನ್ನ ಗ್ರಾಹಕರು', servicePage: 'ಸೇವಾ ಪುಟ',
    addCustomer: 'ಹೊಸ ಗ್ರಾಹಕರನ್ನು ಸೇರಿಸಿ', newCustomer: 'ಹೊಸ ಗ್ರಾಹಕರು', addNewCustomer: 'ಹೊಸ ಗ್ರಾಹಕರನ್ನು ಸೇರಿಸಿ',
    resetBusinessData: 'ವ್ಯವಹಾರದ ಡೇಟಾ ಮರುಹೊಂದಿಸಿ', businessOwner: 'ವ್ಯವಹಾರದ ಮಾಲೀಕರು', businessWorkspace: 'ವ್ಯವಹಾರ',
    businessByVoice: 'ನಿಮ್ಮ ವ್ಯವಹಾರ, ನಿಮ್ಮ ಧ್ವನಿಯಲ್ಲಿ', tellMe: 'ಹೇಳಿ, ಯಾವ ಕೆಲಸ ಮಾಡಬೇಕು?', jobsCustomersPayments: 'ಕೆಲಸ, ಗ್ರಾಹಕರು, ಹಣ — ನಿಮ್ಮದೇ ಮಾತಿನಲ್ಲಿ ಹೇಳಿ.',
    wispr: 'Wispr Flow ಬಳಸಿ ಮಾತನಾಡಿ', dayAtGlance: 'ಇಂದಿನ ಸ್ಥಿತಿ', overview: 'ಇಂದಿನ ಸ್ಥಿತಿ', today: 'ಇಂದು', activeJobs: 'ನಡೆಯುತ್ತಿರುವ ಕೆಲಸಗಳು', toCollect: 'ವಸೂಲಿಸಬೇಕಿದೆ', lookingGood: 'ಇಲ್ಲಿಯವರೆಗೆ ಚೆನ್ನಾಗಿದೆ', viewWork: 'ನಿಮ್ಮ ಕೆಲಸ ನೋಡಿ',
    businessFeed: 'ನಿಮ್ಮ ವ್ಯವಹಾರದ ಸುದ್ದಿ', littleThings: 'ಚಿಕ್ಕ ಕೆಲಸಗಳು, ಸುಲಭವಾಗಿ.', seeAll: 'ಎಲ್ಲವನ್ನೂ ನೋಡಿ', upNext: 'ಮುಂದಿನ ಬುಕ್ಕಿಂಗ್‌ಗಳು', visit: 'ಭೇಟಿ', visits: 'ಭೇಟಿಗಳು', clearDay: 'ಇಂದು ಬುಕ್ಕಿಂಗ್ ಇಲ್ಲ', appointmentsToday: 'ಇಂದಿನ ಬುಕ್ಕಿಂಗ್‌ಗಳು', noAppointments: 'ಇಂದು ಯಾವುದೇ ಬುಕ್ಕಿಂಗ್ ಇಲ್ಲ.', schedule: 'ವೇಳಾಪಟ್ಟಿ ನೋಡಿ', workshop: 'ನಡೆಯುತ್ತಿರುವ ಕೆಲಸಗಳು', inMotion: 'ಕೆಲಸ ನಡೆಯುತ್ತಿದೆ', progress: 'ಪ್ರತಿದಿನ ಕೆಲಸ ಸ್ವಲ್ಪ ಮುಂದೆ ಸಾಗುತ್ತದೆ.', manageJobs: 'ಕೆಲಸಗಳನ್ನು ನಿರ್ವಹಿಸಿ', moneyToCollect: 'ಹಣದ ಲೆಕ್ಕ', stillWithCustomers: 'ಕೆಲವು ಹಣ ಬರಬೇಕಿದೆ. ಒಂದು ನೆನಪಿನ ಸಂದೇಶ ಕಳುಹಿಸಿ.', askPayments: 'ಪಾವತಿಯ ಬಗ್ಗೆ ಕೇಳಿ', reminders: 'ಮಾತನಾಡಬೇಕಾದವರು', kindNudge: 'ಒಂದು ಸೌಮ್ಯ ನೆನಪು?', waitingToHear: 'ಈ ಗ್ರಾಹಕರು ನಿಮ್ಮ ಉತ್ತರಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದ್ದಾರೆ.', askReminders: 'ನೆನಪುಗಳನ್ನು ನೋಡಿ',
    newCustomerCalled: 'ಹೊಸ ಗ್ರಾಹಕರು ಕರೆ ಮಾಡಿದರಾ?', tellVyapariOrAdd: 'Vyapariಗೆ ಹೇಳಿ ಅಥವಾ ಅವರ ವಿನಂತಿಯನ್ನು ಪಟ್ಟಿಗೆ ಸೇರಿಸಿ.', addEnquiry: 'ವಿನಂತಿ ಸೇರಿಸಿ',
    workAllInOne: 'ನಿಮ್ಮ ಎಲ್ಲ ಕೆಲಸ ಒಂದೇ ಜಾಗದಲ್ಲಿ', jobsVisits: 'ಕೆಲಸ ಮತ್ತು ಭೇಟಿಗಳು', simpleList: 'ಏನೂ ತಪ್ಪದಂತೆ ಸರಳ ಪಟ್ಟಿ.', tellVyapari: 'Vyapariಗೆ ಹೇಳಿ', findCustomerOrJob: 'ಗ್ರಾಹಕ ಅಥವಾ ಕೆಲಸ ಹುಡುಕಿ', jobsCount: 'ಕೆಲಸಗಳು', recordPayment: 'ಪಾವತಿ ದಾಖಲಿಸಿ', confirmVisit: 'ಬುಕ್ಕಿಂಗ್ ಖಚಿತಪಡಿಸಿ', startWork: 'ಕೆಲಸ ಪ್ರಾರಂಭಿಸಿ', markComplete: 'ಕೆಲಸ ಪೂರ್ಣಗೊಳಿಸಿ', paid: 'ಪಾವತಿ ಆಗಿದೆ', due: 'ಬಾಕಿ',
    peopleTrust: 'ನಿಮ್ಮ ಗ್ರಾಹಕರು', yourCustomers: 'ನನ್ನ ಗ್ರಾಹಕರು', serviceHistory: 'ಅವರ ಕೆಲಸದ ವಿವರ ಇಲ್ಲಿ ನೋಡಿ.', searchCustomers: 'ಗ್ರಾಹಕರನ್ನು ಹುಡುಕಿ', services: 'ಕೆಲಸಗಳು', service: 'ಕೆಲಸ', phoneMissing: 'ಫೋನ್ ಸಂಖ್ಯೆ ಸೇರಿಸಿಲ್ಲ', allSettled: 'ಎಲ್ಲ ಲೆಕ್ಕ ಮುಗಿದಿದೆ',
    localService: 'ನಿಮ್ಮ ಸ್ಥಳೀಯ ಸೇವೆ', ownerView: 'ಮಾಲೀಕರ ಪುಟ', fixGo: 'FIX & GO · ಇಂದಿರಾನಗರ', goodWork: 'ಒಳ್ಳೆಯ ಕೆಲಸ ಒಂದು ನಮಸ್ಕಾರದಿಂದ ಶುರುವಾಗುತ್ತದೆ.', tellUsFixing: 'ಏನು ಸರಿಪಡಿಸಬೇಕು? ಸಮಯ ನಿಗದಿಪಡಿಸಲು ನಾವು ಸಂಪರ್ಕಿಸುತ್ತೇವೆ.', phoneRepair: 'ಫೋನ್ ರಿಪೇರಿ', laptopHelp: 'ಲ್ಯಾಪ್‌ಟಾಪ್ ರಿಪೇರಿ', batteryReplacement: 'ಬ್ಯಾಟರಿ ಬದಲಾವಣೆ', screenRepair: 'ಸ್ಕ್ರೀನ್ ರಿಪೇರಿ', otherService: 'ಇತರೆ ಸೇವೆ', accessories: 'ಆಕ್ಸೆಸರಿಗಳು', chooseLanguage: 'ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ', requestSent: 'ವಿನಂತಿ ಕಳುಹಿಸಲಾಗಿದೆ', thanks: 'ಧನ್ಯವಾದಗಳು', requestWithTeam: 'ನಿಮ್ಮ ವಿನಂತಿ Fix & Goಗೆ ತಲುಪಿದೆ. ಸಮಯ ಖಚಿತಪಡಿಸಲು ತಂಡ ನಿಮ್ಮನ್ನು ಕರೆ ಮಾಡುತ್ತದೆ.', sendAnother: 'ಇನ್ನೊಂದು ವಿನಂತಿ ಕಳುಹಿಸಿ', newServiceRequest: 'ಹೊಸ ಸೇವಾ ವಿನಂತಿ', whatHelp: 'ನಾವು ಏನು ಸಹಾಯ ಮಾಡಬಹುದು?', readForm: 'ಫಾರ್ಮ್ ಓದಿ', yourName: 'ನಿಮ್ಮ ಹೆಸರು', phoneNumber: 'ಫೋನ್ ಸಂಖ್ಯೆ', callBack: 'ನಾವು ನಿಮಗೆ ಕರೆ ಮಾಡಲು', whatNeed: 'ನಿಮಗೆ ಏನು ಬೇಕು?', tellMore: 'ಇನ್ನಷ್ಟು ತಿಳಿಸಿ', describePlaceholder: 'Wispr Flow ಬಳಸಿ ಹೇಳಿ ಅಥವಾ ಇಲ್ಲಿ ಬರೆಯಿರಿ…', whenWorks: 'ನಿಮಗೆ ಯಾವಾಗ ಅನುಕೂಲ?', optional: '(ಐಚ್ಛಿಕ)', sendRequest: 'ಸೇವಾ ವಿನಂತಿ ಕಳುಹಿಸಿ', privacyNote: 'ಖಾತೆ ಅಗತ್ಯವಿಲ್ಲ. ಅಂಗಡಿ ಸಂಪರ್ಕಿಸಲು ಈ ವಿವರಗಳನ್ನು ಬಳಸುತ್ತದೆ.',
    askVyapari: 'Vyapariಗೆ ಕೇಳಿ', wisprHint: 'Wispr Flow ಬಳಸಿ ಇಲ್ಲಿ ಹೇಳಿ', typeOrDictate: 'ಇಲ್ಲಿ ಬರೆಯಿರಿ ಅಥವಾ Wispr Flow ಬಳಸಿ ಹೇಳಿ…', sendToVyapari: 'Vyapariಗೆ ಕಳುಹಿಸಿ',
    paymentReceived: 'ಪಾವತಿ ಬಂದಿದೆ', recordPaymentTitle: 'ಪಾವತಿ ದಾಖಲಿಸಿ', outstanding: 'ಬಾಕಿ ಮೊತ್ತ', amountReceived: 'ಸ್ವೀಕರಿಸಿದ ಮೊತ್ತ', confirmPayment: 'ಪಾವತಿ ಬಂದಿರುವುದನ್ನು ಖಚಿತಪಡಿಸಿ', saving: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ…',
    addSomeone: 'ಹೊಸ ಗ್ರಾಹಕರು', keepSimple: 'ಈಗ ಹೆಸರು ಸೇರಿಸಿ. ಕೆಲಸದ ವಿವರವನ್ನು ನಂತರ ಸೇರಿಸಬಹುದು.', name: 'ಹೆಸರು', area: 'ಪ್ರದೇಶ', addCustomerButton: 'ಗ್ರಾಹಕರನ್ನು ಸೇರಿಸಿ',
    doubleCheck: 'ಒಮ್ಮೆ ಪರಿಶೀಲಿಸಿ', goAhead: 'ನಾನು ಮುಂದುವರಿಯಲೇ?', understood: 'ನಾನು ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದು', customer: 'ಗ್ರಾಹಕರು', payment: 'ಸ್ವೀಕರಿಸಿದ ಪಾವತಿ', reviewUnderstanding: 'Vyapari ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದು · ಪರಿಶೀಲಿಸಿ', understoodClaude: 'Claude ಅರ್ಥಮಾಡಿಕೊಂಡಿದೆ', yesGo: 'ಹೌದು, ಮುಂದುವರಿಯಿರಿ', working: 'ಕೆಲಸವಾಗುತ್ತಿದೆ…', change: 'ಬೇಡ, ಬದಲಾಯಿಸುತ್ತೇನೆ', cancel: 'ರದ್ದುಮಾಡಿ', close: 'ಮುಚ್ಚಿ', resetNotice: 'ವ್ಯವಹಾರದ ಡೇಟಾ ಮರುಸ್ಥಾಪಿಸಲಾಗಿದೆ.',
    micReady: 'Wispr Flow ಸಿದ್ಧವಾಗಿದೆ. ಮಾತನಾಡಿ, ನಿಮ್ಮ ಮಾತು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.', readAloudUnsupported: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಓದಿ ಕೇಳಿಸುವ ಸೌಲಭ್ಯವಿಲ್ಲ.', errorTryAgain: 'ಏನೋ ತಪ್ಪಾಗಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', noPhoneDue: 'ಯಾವುದೇ ಪಾವತಿ ಬಾಕಿ ಇಲ್ಲ.', greeting: 'ನಮಸ್ಕಾರ', sidebarTipHeading: 'ನೆನಪಿಡಬೇಕಾದ ಒಂದು ಕೆಲಸ ಕಡಿಮೆ', sidebarTipBody: 'ಗ್ರಾಹಕ, ಕೆಲಸ ಅಥವಾ ಪಾವತಿಯನ್ನು Vyapariಗೆ ತಿಳಿಸಿ.', sidebarTipAction: 'ಹೇಳಿ', ownerRole: 'ವ್ಯವಹಾರದ ಮಾಲೀಕರು', resetShort: 'ಡೇಟಾ ಮರುಹೊಂದಿಸಿ', loadDemoData: 'ಮಾದರಿ ಡೇಟಾ ಸೇರಿಸಿ', demoDataDescription: 'ಮಾದರಿ ಗ್ರಾಹಕರು, ಕೆಲಸಗಳು, ಪಾವತಿಗಳು ಮತ್ತು ಫಾಲೋ-ಅಪ್‌ಗಳೊಂದಿಗೆ ಅಪ್ಲಿಕೇಶನ್ ನೋಡಿ.', demoDataLoaded: 'ಈ ವ್ಯವಹಾರಕ್ಕೆ ಮಾದರಿ ದಾಖಲೆಗಳನ್ನು ಸೇರಿಸಲಾಗಿದೆ.',
    ownerLoginTitle: 'ನಿಮ್ಮ ವ್ಯವಹಾರಕ್ಕೆ ಸೈನ್ ಇನ್ ಮಾಡಿ', accessCode: 'ಇಮೇಲ್ ವಿಳಾಸ', accessCodePlaceholder: 'you@yourbusiness.com', continueToBusiness: 'ಸೈನ್ ಇನ್', invalidAccessCode: 'ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ತಪ್ಪಾಗಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', publicEnquiryLink: 'ಗ್ರಾಹಕರಾಗಿ ಸೇವೆ ಬುಕ್ ಮಾಡಿ', signOut: 'ಸೈನ್ ಔಟ್', locationLandmark: 'ಸೇವೆಯ ವಿಳಾಸ ಅಥವಾ ಹತ್ತಿರದ ಗುರುತಿನ ಸ್ಥಳ', locationPlaceholder: 'ರಸ್ತೆ, ಪ್ರದೇಶ ಮತ್ತು ಹತ್ತಿರದ ಗುರುತಿನ ಸ್ಥಳ', openMap: 'Google Maps ನಲ್ಲಿ ತೆರೆಯಿರಿ', copyLocation: 'ವಿಳಾಸ ನಕಲಿಸಿ',
  },
} as const

const API = import.meta.env.VITE_API_URL || ''
type SupabaseAuthConfig = { url: string; anonKey: string }
type AuthSession = { access_token: string; refresh_token: string; expires_in: number; expires_at: number }
let supabaseAuthConfig: SupabaseAuthConfig | null = null
const saveAuthSession = (session: AuthSession) => sessionStorage.setItem('boli-admin-token', JSON.stringify({ ...session, expires_at: session.expires_at || Math.floor(Date.now() / 1000) + session.expires_in }))
const getAuthSession = (): AuthSession | null => { try { const s = sessionStorage.getItem('boli-admin-token'); return s ? JSON.parse(s) as AuthSession : null } catch { return null } }
async function authRequest<T>(path: string, body: Record<string, unknown>, accessToken?: string, method = 'POST'): Promise<T> {
  if (!supabaseAuthConfig) throw new Error('Sign-in is not configured yet. Please try again later.')
  const headers: Record<string, string> = { apikey: supabaseAuthConfig.anonKey, 'Content-Type': 'application/json' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  const res = await fetch(`${supabaseAuthConfig.url}/auth/v1${path}`, { method, headers, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.msg || data.message || data.error_description || data.error || 'Could not complete sign-in. Please try again.')
  return data as T
}
const money = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
const shortDate = (raw: string | null, locale = 'en-IN', language: Language = 'en') => raw ? new Date(`${raw}T00:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : ({ en: 'Date to confirm', hi: 'तारीख तय करें', bn: 'তারিখ ঠিক করুন', kn: 'ದಿನಾಂಕ ನಿಗದಿಪಡಿಸಿ' }[language])
const localStatus = (status: string, language: Language) => {
  const labels: Record<Language, Record<string, string>> = {
    en: {}, hi: { 'Booking requested': 'बुकिंग का अनुरोध', Confirmed: 'पक्का', 'In progress': 'काम जारी', Completed: 'पूरा हुआ', Cancelled: 'रद्द', 'New enquiry': 'नई रिक्वेस्ट' },
    bn: { 'Booking requested': 'বুকিংয়ের অনুরোধ', Confirmed: 'নিশ্চিত', 'In progress': 'কাজ চলছে', Completed: 'সম্পূর্ণ', Cancelled: 'বাতিল', 'New enquiry': 'নতুন অনুরোধ' },
    kn: { 'Booking requested': 'ಬುಕಿಂಗ್ ವಿನಂತಿ', Confirmed: 'ಖಚಿತವಾಗಿದೆ', 'In progress': 'ಕೆಲಸ ನಡೆಯುತ್ತಿದೆ', Completed: 'ಪೂರ್ಣಗೊಂಡಿದೆ', Cancelled: 'ರದ್ದಾಗಿದೆ', 'New enquiry': 'ಹೊಸ ವಿನಂತಿ' },
  }
  return labels[language][status] || status
}
const indiaDateParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
const todayISO = `${indiaDateParts.find(p => p.type === 'year')?.value}-${indiaDateParts.find(p => p.type === 'month')?.value}-${indiaDateParts.find(p => p.type === 'day')?.value}`

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let session = getAuthSession()
  if (session && session.expires_at < Math.floor(Date.now() / 1000) + 60 && supabaseAuthConfig) {
    try {
      const refreshed = await authRequest<AuthSession>('/token?grant_type=refresh_token', { refresh_token: session.refresh_token })
      saveAuthSession(refreshed); session = refreshed
    } catch { sessionStorage.removeItem('boli-admin-token'); session = null }
  }
  const headers = new Headers(init?.headers)
  headers.set('Content-Type', 'application/json')
  if (session?.access_token) headers.set('Authorization', `Bearer ${session.access_token}`)
  const res = await fetch(`${API}/api${path}`, { ...init, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.detail || 'Something went wrong. Please try again.')
  return data as T
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('boli-language')
    return saved === 'hi' || saved === 'bn' || saved === 'kn' ? saved : 'en'
  })
  const t = (key: keyof typeof copy.en) => copy[language][key]
  const [authRequired, setAuthRequired] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot' | 'reset'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [authError, setAuthError] = useState('')
  const [tab, setTab] = useState<Tab>('home')
  const [data, setData] = useState<Snapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [command, setCommand] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [assistantReply, setAssistantReply] = useState('')
  const [pending, setPending] = useState<Action | null>(null)
  const [micMessage, setMicMessage] = useState('')
  const [enquirySent, setEnquirySent] = useState(false)
  const [enquiry, setEnquiry] = useState({ name: '', phone: '', service: 'Phone repair', description: '', location: '', preferred_date: '' })
  const [customerFormOpen, setCustomerFormOpen] = useState(false)
  const [paymentJob, setPaymentJob] = useState<Job | null>(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', area: '' })
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const enquiryInputRef = useRef<HTMLTextAreaElement>(null)

  const refresh = useCallback(async () => {
    try { setData(await request<Snapshot>('/snapshot')) }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not reach Vyapari. Start the API and refresh.') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    let active = true
    const initialize = async () => {
      try {
        const config = await request<{ owner_access_required: boolean; supabase_url: string; supabase_anon_key: string }>('/config')
        if (!active) return
        if (config.supabase_url && config.supabase_anon_key) supabaseAuthConfig = { url: config.supabase_url, anonKey: config.supabase_anon_key }
        setAuthRequired(config.owner_access_required)
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
        const recoveryToken = hash.get('access_token')
        const authType = hash.get('type')
        if (recoveryToken && authType === 'recovery') {
          const recoverySession: AuthSession = { access_token: recoveryToken, refresh_token: hash.get('refresh_token') || '', expires_in: Number(hash.get('expires_in') || 3600), expires_at: Number(hash.get('expires_at') || Math.floor(Date.now() / 1000) + 3600) }
          saveAuthSession(recoverySession); setAuthMode('reset'); window.history.replaceState({}, document.title, window.location.pathname + window.location.search)
          if (active) setLoading(false)
          return
        }
        if (recoveryToken && authType === 'signup') {
          saveAuthSession({ access_token: recoveryToken, refresh_token: hash.get('refresh_token') || '', expires_in: Number(hash.get('expires_in') || 3600), expires_at: Number(hash.get('expires_at') || Math.floor(Date.now() / 1000) + 3600) })
          window.history.replaceState({}, document.title, window.location.pathname + window.location.search)
        }
        const savedToken = getAuthSession()
        if (config.owner_access_required && !savedToken) { setLoading(false); return }
        if (config.owner_access_required) await request('/auth/verify', { method: 'POST' })
        if (!active) return
        setAuthenticated(true)
        await refresh()
      } catch {
        sessionStorage.removeItem('boli-admin-token')
        if (active) { setAuthenticated(false); setLoading(false) }
      }
    }
    void initialize()
    return () => { active = false }
  }, [refresh])
  useEffect(() => {
    localStorage.setItem('boli-language', language)
    document.documentElement.lang = language === 'hi' ? 'hi-IN' : language === 'bn' ? 'bn-IN' : language === 'kn' ? 'kn-IN' : 'en-IN'
  }, [language])
  useEffect(() => {
    const id = notice ? window.setTimeout(() => setNotice(''), 4600) : undefined
    return () => { if (id) window.clearTimeout(id) }
  }, [notice])

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) { setNotice(t('readAloudUnsupported')); return }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language === 'hi' ? 'hi-IN' : language === 'bn' ? 'bn-IN' : language === 'kn' ? 'kn-IN' : 'en-IN'
    utterance.rate = 0.88
    window.speechSynthesis.speak(utterance)
  }

  const loginOwner = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      const result = await authRequest<AuthSession>('/token?grant_type=password', { email: email.trim(), password })
      saveAuthSession(result)
      setAuthenticated(true); setAuthError(''); setPassword('')
      await refresh()
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : t('invalidAccessCode'))
    }
  }

  const registerOwner = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      const result = await authRequest<{ access_token?: string; refresh_token?: string; expires_in?: number; user?: { id: string } }>(`/signup?redirect_to=${encodeURIComponent(window.location.origin + '/')}`, { email: email.trim(), password, data: { business_name: businessName.trim() } })
      if (result.access_token) {
        saveAuthSession({ access_token: result.access_token, refresh_token: result.refresh_token || '', expires_in: result.expires_in || 3600, expires_at: Math.floor(Date.now() / 1000) + (result.expires_in || 3600) })
        setAuthenticated(true); setPassword(''); setAuthError(''); await refresh()
      } else {
        setAuthMode('signin'); setPassword(''); setAuthError('')
        setNotice(language === 'hi' ? 'ईमेल पर पुष्टि लिंक भेजा है। लिंक खोलकर अकाउंट चालू करें।' : language === 'bn' ? 'ইমেলে নিশ্চিতকরণ লিঙ্ক পাঠানো হয়েছে। লিঙ্কটি খুলে অ্যাকাউন্ট চালু করুন।' : language === 'kn' ? 'ಇಮೇಲ್ ದೃಢೀಕರಣ ಲಿಂಕ್ ಕಳುಹಿಸಲಾಗಿದೆ. ಅದನ್ನು ತೆರೆಯಿರಿ.' : 'Check your email for a confirmation link to activate your account.')
      }
    } catch (error) { setAuthError(error instanceof Error ? error.message : t('errorTryAgain')) }
  }

  const requestPasswordReset = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await authRequest('/recover?redirect_to=' + encodeURIComponent(`${window.location.origin}/`), { email: email.trim() })
      setNotice(language === 'hi' ? 'अगर इस ईमेल से अकाउंट है, तो पासवर्ड बदलने का लिंक भेज दिया है।' : language === 'bn' ? 'এই ইমেলে অ্যাকাউন্ট থাকলে পাসওয়ার্ড বদলের লিঙ্ক পাঠানো হয়েছে।' : language === 'kn' ? 'ಈ ಇಮೇಲ್‌ಗೆ ಖಾತೆ ಇದ್ದರೆ ಪಾಸ್‌ವರ್ಡ್ ಬದಲಿಸುವ ಲಿಂಕ್ ಕಳುಹಿಸಲಾಗಿದೆ.' : 'If an account exists for this email, a password reset link has been sent.')
      setAuthMode('signin'); setAuthError('')
    } catch (error) { setAuthError(error instanceof Error ? error.message : t('errorTryAgain')) }
  }

  const updateRecoveredPassword = async (event: React.FormEvent) => {
    event.preventDefault()
    const session = getAuthSession()
    if (!session) { setAuthMode('forgot'); setAuthError('Open the password reset link from your email first.'); return }
    try {
      await authRequest('/user', { password }, session.access_token, 'PUT')
      sessionStorage.removeItem('boli-admin-token'); setPassword(''); setAuthMode('signin'); setAuthError('')
      setNotice(language === 'hi' ? 'पासवर्ड बदल गया। अब साइन इन करें।' : language === 'bn' ? 'পাসওয়ার্ড বদলেছে। এবার সাইন ইন করুন।' : language === 'kn' ? 'ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಗಿದೆ. ಈಗ ಸೈನ್ ಇನ್ ಮಾಡಿ.' : 'Password updated. Sign in with your new password.')
    } catch (error) { setAuthError(error instanceof Error ? error.message : t('errorTryAgain')) }
  }

  const logoutOwner = () => {
    const session = getAuthSession()
    if (session && supabaseAuthConfig) void authRequest('/logout', {}, session.access_token).catch(() => {})
    sessionStorage.removeItem('boli-admin-token')
    setAuthenticated(false); setData(null); setTab('home')
  }

  const sendCommand = async () => {
    if (command.trim().length < 2 || busy) return
    setBusy(true); setAssistantReply('')
    try {
      const result = await request<{ action: Action; message: string; needs_confirmation?: boolean; snapshot?: Snapshot }>('/assistant', {
        method: 'POST', body: JSON.stringify({ text: command.trim() }),
      })
      if (result.needs_confirmation) setPending(result.action)
      else {
        setAssistantReply(result.message)
        if (result.snapshot) setData(result.snapshot)
        speak(result.message)
      }
    } catch (error) { setAssistantReply(error instanceof Error ? error.message : 'I could not process that. Try saying it another way.') }
    finally { setBusy(false) }
  }

  const confirmAction = async () => {
    if (!pending) return
    setBusy(true)
    try {
      const result = await request<{ message: string; snapshot: Snapshot }>('/assistant', {
        method: 'POST', body: JSON.stringify({ text: command.trim(), confirm: true, pending_action: pending }),
      })
      setData(result.snapshot); setAssistantReply(result.message); setPending(null); setCommand(''); speak(result.message)
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not finish that action.'); setPending(null) }
    finally { setBusy(false) }
  }

  const startRecording = (target: 'command' | 'enquiry' = 'command') => {
    setMicMessage('Wispr Flow dictation is ready. Start Wispr dictation and your words will appear here.')
    if (target === 'enquiry') enquiryInputRef.current?.focus()
    else inputRef.current?.focus()
  }

  const submitEnquiry = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      await request('/enquiries', { method: 'POST', body: JSON.stringify({ ...enquiry, preferred_date: enquiry.preferred_date || null }) })
      setEnquirySent(true)
      if (!authRequired || authenticated) await refresh()
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not send your request.') }
  }

  const changeStatus = async (job: Job, status: string) => {
    try { const result = await request<{ snapshot: Snapshot }>(`/jobs/${job.id}/status`, { method: 'POST', body: JSON.stringify({ status }) }); setData(result.snapshot); setNotice(`${job.customer}’s job marked ${status.toLowerCase()}.`) }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not update job.') }
  }

  const recordPayment = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!paymentJob) return
    setBusy(true)
    try {
      const result = await request<{ message: string; snapshot: Snapshot }>(`/jobs/${paymentJob.id}/payment`, { method: 'POST', body: JSON.stringify({ amount: Number(paymentAmount) }) })
      setData(result.snapshot); setNotice(result.message); setPaymentJob(null); setPaymentAmount('')
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not record payment.') }
    finally { setBusy(false) }
  }

  const completeFollowup = async (followupId: string) => {
    try { const result = await request<{ message: string; snapshot: Snapshot }>(`/followups/${followupId}/done`, { method: 'POST' }); setData(result.snapshot); setNotice(result.message) }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not update reminder.') }
  }

  const resetBusinessData = async () => {
    try { await request('/demo/reset', { method: 'POST' }); await refresh(); setNotice(t('resetNotice')) }
    catch (error) { setNotice(error instanceof Error ? error.message : t('errorTryAgain')) }
  }

  const loadBusinessDemo = async () => {
    setBusy(true)
    try {
      const result = await request<{ message: string; snapshot: Snapshot }>('/demo/load', { method: 'POST' })
      setData(result.snapshot)
      setNotice(language === 'en' ? result.message : t('demoDataLoaded'))
    } catch (error) { setNotice(error instanceof Error ? error.message : t('errorTryAgain')) }
    finally { setBusy(false) }
  }

  const submitCustomer = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      const result = await request<{ message: string; snapshot: Snapshot }>('/customers', { method: 'POST', body: JSON.stringify(newCustomer) })
      setData(result.snapshot); setNotice(result.message); setCustomerFormOpen(false); setNewCustomer({ name: '', phone: '', area: '' })
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not add the customer.') }
  }

  if (loading) return <div className="loading"><span className="brand-mark">v</span><p>Getting your business ready…</p></div>
  if (authRequired && !authenticated && tab !== 'discover') {
    const labels = language === 'hi' ? { create: 'खाता बनाएँ', forgot: 'पासवर्ड भूल गए?', reset: 'नया पासवर्ड बनाएँ', name: 'व्यवसाय का नाम', signIn: 'साइन इन करें', createAction: 'खाता बनाएँ', sendReset: 'रीसेट लिंक भेजें', update: 'पासवर्ड बदलें', back: 'साइन इन पर वापस जाएँ', switch: 'नया अकाउंट? खाता बनाएँ', have: 'पहले से खाता है? साइन इन करें', password: 'पासवर्ड', min: 'कम से कम 8 अक्षर' } : language === 'bn' ? { create: 'অ্যাকাউন্ট তৈরি করুন', forgot: 'পাসওয়ার্ড ভুলে গেছেন?', reset: 'নতুন পাসওয়ার্ড দিন', name: 'ব্যবসার নাম', signIn: 'সাইন ইন করুন', createAction: 'অ্যাকাউন্ট তৈরি করুন', sendReset: 'রিসেট লিঙ্ক পাঠান', update: 'পাসওয়ার্ড বদলান', back: 'সাইন ইন-এ ফিরুন', switch: 'নতুন ব্যবসা? অ্যাকাউন্ট তৈরি করুন', have: 'আগে থেকেই অ্যাকাউন্ট আছে? সাইন ইন', password: 'পাসওয়ার্ড', min: 'কমপক্ষে ৮ অক্ষর' } : language === 'kn' ? { create: 'ಖಾತೆ ರಚಿಸಿ', forgot: 'ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?', reset: 'ಹೊಸ ಪಾಸ್‌ವರ್ಡ್ ರಚಿಸಿ', name: 'ವ್ಯವಹಾರದ ಹೆಸರು', signIn: 'ಸೈನ್ ಇನ್', createAction: 'ಖಾತೆ ರಚಿಸಿ', sendReset: 'ರೀಸೆಟ್ ಲಿಂಕ್ ಕಳುಹಿಸಿ', update: 'ಪಾಸ್‌ವರ್ಡ್ ಬದಲಿಸಿ', back: 'ಸೈನ್ ಇನ್‌ಗೆ ಹಿಂತಿರುಗಿ', switch: 'ಹೊಸ ವ್ಯವಹಾರವೇ? ಖಾತೆ ರಚಿಸಿ', have: 'ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ? ಸೈನ್ ಇನ್', password: 'ಪಾಸ್‌ವರ್ಡ್', min: 'ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳು' } : { create: 'Create a business account', forgot: 'Forgot password?', reset: 'Set a new password', name: 'Business name', signIn: 'Sign in', createAction: 'Create account', sendReset: 'Send reset link', update: 'Update password', back: 'Back to sign in', switch: 'New business owner? Create an account', have: 'Already have an account? Sign in', password: 'Password', min: 'At least 8 characters' }
    const submitAuth = authMode === 'signup' ? registerOwner : authMode === 'forgot' ? requestPasswordReset : authMode === 'reset' ? updateRecoveredPassword : loginOwner
    const heading = authMode === 'signup' ? labels.create : authMode === 'forgot' ? labels.forgot : authMode === 'reset' ? labels.reset : t('ownerLoginTitle')
    const action = authMode === 'signup' ? labels.createAction : authMode === 'forgot' ? labels.sendReset : authMode === 'reset' ? labels.update : labels.signIn
    return <main className="auth-page"><div className="auth-card"><div className="brand"><span className="brand-mark">v</span><span>vyapari<span className="brand-dot">.</span></span></div><h1>{heading}</h1><form onSubmit={submitAuth}>{authMode === 'signup' && <label>{labels.name}<input required minLength={2} maxLength={120} value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder={labels.name}/></label>}<label>{t('accessCode')}<input autoComplete="username" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder={t('accessCodePlaceholder')}/></label>{authMode !== 'forgot' && <label>{labels.password}<input autoComplete={authMode === 'signup' || authMode === 'reset' ? 'new-password' : 'current-password'} minLength={authMode === 'signup' || authMode === 'reset' ? 8 : undefined} type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder={authMode === 'signup' || authMode === 'reset' ? labels.min : '••••••••'}/></label>}{authError && <p className="auth-error" role="alert">{authError}</p>}{notice && <p className="auth-message" role="status">{notice}</p>}<button className="primary-wide" type="submit">{action} <ArrowUpRight size={17}/></button></form>{authMode === 'signin' && <button className="auth-public-link" onClick={() => { setAuthMode('forgot'); setNotice(''); setAuthError('') }}>{labels.forgot}</button>}{(authMode === 'signin' || authMode === 'signup') && <button className="auth-public-link" onClick={() => { setAuthMode(authMode === 'signup' ? 'signin' : 'signup'); setNotice(''); setAuthError('') }}>{authMode === 'signup' ? labels.have : labels.switch}</button>}{(authMode === 'forgot' || authMode === 'reset') && <button className="auth-public-link" onClick={() => { setAuthMode('signin'); setNotice(''); setAuthError('') }}>{labels.back}</button>}<button className="auth-public-link" onClick={() => setTab('discover')}>{t('publicEnquiryLink')}</button><label className="language-picker auth-language" aria-label={t('chooseLanguage')}><span>文</span><select value={language} onChange={e => setLanguage(e.target.value as Language)} aria-label={t('chooseLanguage')}><option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option><option value="kn">ಕನ್ನಡ</option></select></label></div></main>
  }

  const filteredJobs = data?.jobs.filter(job => `${job.customer} ${job.service} ${job.status}`.toLowerCase().includes(query.toLowerCase())) ?? []
  const jobsForToday = data?.jobs.filter(job => job.appointment === todayISO) ?? []
  const activeJobs = data?.jobs.filter(job => job.status !== 'Completed' && job.status !== 'Cancelled') ?? []
  const dateLocale = language === 'hi' ? 'hi-IN' : language === 'bn' ? 'bn-IN' : language === 'kn' ? 'kn-IN' : 'en-IN'
  const todayLabel = new Intl.DateTimeFormat(dateLocale, { timeZone: 'Asia/Kolkata', weekday: 'long', day: '2-digit', month: 'long' }).format(new Date()).toUpperCase()

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">v</span><span>vyapari<span className="brand-dot">.</span></span></div>
      <div className="side-business"><div className="business-avatar">FG</div><div><strong>{data?.business.name}</strong><span>{data?.business.location}</span></div><ChevronDown size={16}/></div>
      <nav className="side-nav" aria-label="Main navigation">
        <NavButton icon={<Home/>} label={t('home')} active={tab === 'home'} onClick={() => setTab('home')}/>
        <NavButton icon={<ListChecks/>} label={t('jobs')} count={activeJobs.length} active={tab === 'jobs'} onClick={() => setTab('jobs')}/>
        <NavButton icon={<Users/>} label={t('customers')} active={tab === 'customers'} onClick={() => setTab('customers')}/>
        <NavButton icon={<ShoppingBag/>} label={t('servicePage')} active={tab === 'discover'} onClick={() => setTab('discover')}/>
      </nav>
      <div className="sidebar-tip"><Sparkles size={18}/><strong>{t('sidebarTipHeading')}</strong><p>{t('sidebarTipBody')}</p><button onClick={() => { setTab('home'); inputRef.current?.focus() }}>{t('sidebarTipAction')} <ChevronRight size={15}/></button></div>
      {!authRequired && <button className="side-settings" onClick={resetBusinessData}><RotateCcw size={17}/> {t('resetBusinessData')}</button>}
      {authRequired && <button className="side-settings" onClick={logoutOwner}><X size={17}/> {t('signOut')}</button>}
      <div className="side-profile"><div className="owner-avatar">A</div><div><strong>{data?.business.owner}</strong><span>{t('ownerRole')}</span></div><Settings size={17}/></div>
    </aside>

    <main className="main-content">
      <header className="topbar">
        <div className="crumb"><span>{tab === 'home' ? t('home') : tab === 'jobs' ? t('jobs') : tab === 'customers' ? t('customers') : t('servicePage')}</span><span className="live-dot"/> <small>{data?.business.name || t('businessWorkspace')}</small></div>
        <div className="top-actions"><label className="language-picker" aria-label={t('chooseLanguage')}><span>文</span><select value={language} onChange={e => setLanguage(e.target.value as Language)} aria-label={t('chooseLanguage')}><option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option><option value="kn">ಕನ್ನಡ</option></select></label><button className="icon-button quiet" aria-label="Notifications"><Bell size={19}/><i/></button><div className="top-owner"><div className="owner-avatar">A</div><ChevronDown size={15}/></div></div>
      </header>

      {tab === 'home' && <section className="page home-page">
        <div className="welcome-row"><div><p className="eyebrow">{todayLabel}</p><h1>{t('greeting')}, {data?.business.owner}<span className="wave">✦</span></h1><p className="subheading">{language === 'en' ? 'Here’s what’s happening at your shop today.' : language === 'hi' ? 'आज आपकी दुकान में क्या हो रहा है।' : language === 'bn' ? 'আজ আপনার দোকানে কী হচ্ছে, এক নজরে দেখুন।' : 'ಇಂದು ನಿಮ್ಮ ಅಂಗಡಿಯಲ್ಲಿ ಏನು ನಡೆಯುತ್ತಿದೆ ಎಂದು ನೋಡಿ.'}</p></div>{!authRequired && <button className="outline-action" onClick={resetBusinessData}><RotateCcw size={15}/> {t('resetShort')}</button>}</div>

        {authRequired && data && data.customers.length === 0 && data.jobs.length === 0 && <section className="demo-seed-card"><div className="demo-seed-copy"><span className="demo-seed-icon"><Sparkles size={18}/></span><div><strong>{t('loadDemoData')}</strong><p>{t('demoDataDescription')}</p></div></div><button className="primary-small" disabled={busy} onClick={() => void loadBusinessDemo()}>{busy ? t('working') : t('loadDemoData')} <ArrowUpRight size={15}/></button></section>}

        <div className="top-grid">
          <section className="voice-hero">
            <div className="hero-copy"><span className="hero-kicker"><AudioLines size={15}/> {t('businessByVoice')}</span><h2>{t('tellMe')}</h2><p>{t('jobsCustomersPayments')}</p></div>
            <div className="hero-mic-wrap"><button className="hero-mic" onClick={() => startRecording()} aria-label="Focus message for Wispr dictation"><Mic size={29} fill="currentColor"/></button><span>{t('wispr')}</span></div>
            <div className="hero-spark spark-one">✳</div><div className="hero-spark spark-two">✳</div>
          </section>
          <section className="summary-card">
            <div className="section-title"><div><p className="eyebrow">{t('dayAtGlance')}</p><h2>{t('overview')}</h2></div><button className="round-arrow" onClick={() => speak(`${data?.summary.today} appointments today. ${data?.summary.active} active jobs. ${money(data?.summary.pending || 0)} pending.`)} aria-label="Read today's overview"><Volume2 size={17}/></button></div>
            <div className="summary-stats">
              <div className="stat"><span className="stat-icon coral"><CalendarDays size={17}/></span><strong>{data?.summary.today ?? 0}</strong><small>{t('today')}</small></div>
              <div className="stat"><span className="stat-icon lilac"><ListChecks size={17}/></span><strong>{data?.summary.active ?? 0}</strong><small>{t('activeJobs')}</small></div>
              <div className="stat"><span className="stat-icon mint"><CircleDollarSign size={17}/></span><strong>{money(data?.summary.pending ?? 0)}</strong><small>{t('toCollect')}</small></div>
            </div>
            <div className="summary-foot"><span><span className="live-dot"/> {t('lookingGood')}</span><button onClick={() => setTab('jobs')}>{t('viewWork')} <ArrowUpRight size={15}/></button></div>
          </section>
        </div>

        <div className="feed-heading"><div><p className="eyebrow">{t('businessFeed')}</p><h2>{t('littleThings')}</h2></div><button className="text-action" onClick={() => setTab('jobs')}>{t('seeAll')} <ChevronRight size={16}/></button></div>
        <div className="feed-grid">
          <section className="feed-card coral-card">
            <div className="card-top"><span className="card-label"><span className="mini-dot coral-dot"/> {t('upNext')}</span><button className="speaker" onClick={() => speak(jobsForToday.length ? `${jobsForToday.length} appointment${jobsForToday.length > 1 ? 's' : ''} today. ${jobsForToday.map(j => `${j.customer}, ${j.service}`).join('. ')}` : 'You have no appointments today.')} aria-label="Read upcoming appointments"><Volume2 size={17}/></button></div>
            <div className="card-big">{jobsForToday.length ? `${jobsForToday.length} ${jobsForToday.length > 1 ? t('visits') : t('visit')}` : t('clearDay')}</div><p>{jobsForToday.length ? t('appointmentsToday') : t('noAppointments')}</p>
            <div className="appointment-list">{jobsForToday.slice(0, 2).map(job => <div className="appointment-row" key={job.id}><div className="appointment-icon"><Clock3 size={16}/></div><div><strong>{job.customer}</strong><span>{job.service}</span></div><small>{shortDate(job.appointment, dateLocale, language)}</small></div>)}</div>
            <button className="card-link" onClick={() => setTab('jobs')}>{t('schedule')} <ChevronRight size={16}/></button>
            <div className="card-illustration calendar-illus"><CalendarDays size={66}/><span>28</span><i>✳</i></div>
          </section>

          <section className="feed-card lilac-card">
            <div className="card-top"><span className="card-label"><span className="mini-dot lilac-dot"/> {t('workshop')}</span><button className="speaker" onClick={() => speak(`${activeJobs.length} active jobs. ${activeJobs.slice(0, 3).map(j => `${j.customer}, ${j.service}, ${j.status}`).join('. ')}`)} aria-label="Read active jobs"><Volume2 size={17}/></button></div>
            <div className="card-big">{activeJobs.length} {t('inMotion')}</div><p>{t('progress')}</p>
            <div className="mini-job-list">{activeJobs.slice(0, 2).map((job, i) => <div className="mini-job" key={job.id}><span className={`job-emoji job-${i}`}>{i === 0 ? '📱' : '🧰'}</span><div><strong>{job.customer}</strong><span>{job.service}</span></div><span className="status-pill">{localStatus(job.status, language)}</span></div>)}</div>
            <button className="card-link" onClick={() => setTab('jobs')}>{t('manageJobs')} <ChevronRight size={16}/></button>
            <div className="card-illustration wrench-illus">🪛<span>✦</span></div>
          </section>

          <section className="feed-card mint-card">
            <div className="card-top"><span className="card-label"><span className="mini-dot mint-dot"/> {t('moneyToCollect')}</span><button className="speaker" onClick={() => speak(`${money(data?.summary.pending || 0)} pending from customers.`)} aria-label="Read pending payments"><Volume2 size={17}/></button></div>
            <div className="card-big">{money(data?.summary.pending || 0)}</div><p>{t('stillWithCustomers')}</p>
            <div className="payment-chips">{data?.jobs.filter(j => j.pending > 0).slice(0, 3).map(j => <button key={j.id} onClick={() => { setCommand(`${j.customer} se ${j.pending} rupaye payment pending hai`); inputRef.current?.focus() }}>{j.customer.split(' ')[0]} <b>{money(j.pending)}</b></button>)}</div>
            <button className="card-link" onClick={() => { setCommand('Show pending payments'); inputRef.current?.focus() }}>{t('askPayments')} <ChevronRight size={16}/></button>
            <div className="card-illustration coin-illus">₹<span>✦</span></div>
          </section>

          <section className="feed-card peach-card">
            <div className="card-top"><span className="card-label"><span className="mini-dot peach-dot"/> {t('reminders')}</span><button className="speaker" onClick={() => speak(data?.followups.filter(f => !f.done).map(f => `${f.customer}: ${f.message}`).join('. ') || 'You are all caught up.')} aria-label="Read reminders"><Volume2 size={17}/></button></div>
            <div className="card-big">{t('kindNudge')}</div><p>{t('waitingToHear')}</p>
            <div className="reminder-list">{data?.followups.filter(f => !f.done).slice(0, 2).map(f => <button className="reminder-row reminder-action" key={f.id} onClick={() => void completeFollowup(f.id)} aria-label={`Mark ${f.customer} follow-up done`}><div className="reminder-avatar">{f.customer[0]}</div><div><strong>{f.customer}</strong><span>{f.message}</span></div><Check size={15}/></button>)}</div>
            <button className="card-link" onClick={() => { setCommand('Read my follow-ups'); inputRef.current?.focus() }}>{t('askReminders')} <ChevronRight size={16}/></button>
            <div className="card-illustration note-illus">✎<span>✳</span></div>
          </section>
        </div>

        <section className="quick-add"><div className="quick-icon"><Plus size={20}/></div><div><strong>{t('newCustomerCalled')}</strong><span>{t('tellVyapariOrAdd')}</span></div><button onClick={() => setTab('discover')}>{t('addEnquiry')} <ArrowUpRight size={15}/></button></section>
      </section>}

      {tab === 'jobs' && <section className="page list-page"><div className="page-title"><div><p className="eyebrow">{t('workAllInOne')}</p><h1>{t('jobsVisits')}</h1><p className="subheading">{t('simpleList')}</p></div><button className="add-button" onClick={() => { setTab('home'); inputRef.current?.focus() }}><Plus size={18}/> {t('tellVyapari')}</button></div>
        <div className="filter-row"><label className="search-field"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('findCustomerOrJob')}/></label><div className="filter-count">{filteredJobs.length} {t('jobsCount')}</div></div>
        <div className="job-grid">{filteredJobs.map((job, i) => <article className={`job-card job-tint-${i % 3}`} key={job.id}><div className="job-card-top"><span className="job-emoji">{job.service.toLowerCase().includes('phone') || job.service.toLowerCase().includes('screen') ? '📱' : '🧰'}</span><span className={`status-tag ${job.status === 'Completed' ? 'done' : job.status === 'Booking requested' ? 'new' : ''}`}>{localStatus(job.status, language)}</span></div><h3>{job.service}</h3><p className="job-customer"><span className="avatar-small">{job.customer[0]}</span>{job.customer}</p><p className="job-desc">{job.description}</p>{job.location && <div className="job-location-row"><MapPin size={14}/><span>{job.location}</span><button type="button" title={t('copyLocation')} aria-label={t('copyLocation')} onClick={() => void navigator.clipboard.writeText(job.location).then(() => setNotice(t('copyLocation'))).catch(() => setNotice(t('errorTryAgain')))}><Copy size={13}/></button><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(job.location)}`} target="_blank" rel="noreferrer">{t('openMap')}</a></div>}<div className="job-meta"><span><CalendarDays size={15}/> {shortDate(job.appointment, dateLocale, language)}</span><span><CircleDollarSign size={15}/> {job.pending ? `${money(job.pending)} ${t('due')}` : t('paid')}</span></div><div className="job-actions">{job.pending > 0 && <button className="secondary-small" onClick={() => { setPaymentJob(job); setPaymentAmount(String(job.pending)) }}>{t('recordPayment')}</button>}{job.status === 'Booking requested' && <button className="secondary-small" onClick={() => void changeStatus(job, 'Confirmed')}>{t('confirmVisit')}</button>}{job.status !== 'In progress' && job.status !== 'Completed' && job.status !== 'Cancelled' && <button className="primary-small" onClick={() => void changeStatus(job, 'In progress')}>{t('startWork')}</button>}{job.status === 'In progress' && <button className="secondary-small" onClick={() => void changeStatus(job, 'Completed')}>{t('markComplete')}</button>}</div><button className="job-speaker" aria-label={`Read ${job.service}`} onClick={() => speak(`${job.customer}. ${job.service}. ${job.description}. Status ${job.status}. ${job.pending ? `Pending ${money(job.pending)}.` : 'Payment complete.'}`)}><Volume2 size={16}/></button></article>)}</div>
      </section>}

      {tab === 'customers' && <section className="page list-page"><div className="page-title"><div><p className="eyebrow">{t('peopleTrust')}</p><h1>{t('yourCustomers')}</h1><p className="subheading">{t('serviceHistory')}</p></div><button className="add-button" onClick={() => setCustomerFormOpen(true)}><Plus size={18}/> {t('addCustomer')}</button></div>
        <label className="search-field customer-search"><Search size={18}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('searchCustomers')}/></label>
        <div className="customer-grid">{data?.customers.filter(c => c.name.toLowerCase().includes(query.toLowerCase()) || c.area.toLowerCase().includes(query.toLowerCase())).map((customer, i) => { const jobs = data.jobs.filter(j => j.customer === customer.name); const due = jobs.reduce((sum, j) => sum + j.pending, 0); return <article className="customer-card" key={customer.id}><div className={`customer-avatar customer-${i % 4}`}>{customer.name[0]}</div><div className="customer-main"><div className="customer-name-row"><h3>{customer.name}</h3><button className="speaker" onClick={() => speak(`${customer.name}. ${jobs.length} service records. ${due ? `${money(due)} pending.` : 'No payment due.'}`)} aria-label={`Read ${customer.name}'s summary`}><Volume2 size={16}/></button></div><p><MapPin size={14}/>{customer.area || 'Bengaluru'} <span>·</span> {jobs.length} {jobs.length === 1 ? t('service') : t('services')}</p><div className="customer-bottom"><a href={`tel:${customer.phone}`}><Phone size={14}/>{customer.phone || t('phoneMissing')}</a><b className={due ? 'due-text' : 'paid-text'}>{due ? `${money(due)} ${t('due')}` : t('allSettled')}</b></div></div></article> })}</div>
      </section>}

      {tab === 'discover' && <section className="page enquiry-page"><div className="public-top"><div className="brand"><span className="brand-mark">v</span><span>vyapari<span className="brand-dot">.</span></span></div><div className="public-top-actions"><span className="public-tag">{t('localService')}</span><button className="owner-view-link" onClick={() => setTab('home')}>{t('ownerView')} <ArrowUpRight size={14}/></button></div></div><section className="public-hero"><p className="eyebrow">{t('fixGo')}</p><h1>{t('goodWork')}</h1><p>{t('tellUsFixing')}</p><div className="public-service-list"><span>📱 {t('phoneRepair')}</span><span>💻 {t('laptopHelp')}</span><span>🔌 {t('accessories')}</span></div><div className="public-hero-art">🧰<i>✦</i><b>✳</b></div></section>
        <section className="enquiry-form-card">{enquirySent ? <div className="enquiry-success"><div className="success-check"><Check size={28}/></div><p className="eyebrow">{t('requestSent')}</p><h2>{t('thanks')}, {enquiry.name.split(' ')[0]}!</h2><p>{t('requestWithTeam')}</p><button className="primary-wide" onClick={() => { setEnquirySent(false); setEnquiry({ name: '', phone: '', service: 'Phone repair', description: '', location: '', preferred_date: '' }) }}>{t('sendAnother')}</button></div> : <><div className="enquiry-form-head"><div><p className="eyebrow">{t('newServiceRequest')}</p><h2>{t('whatHelp')}</h2></div><button className="speaker" aria-label={t('readForm')} onClick={() => speak(`${t('yourName')}. ${t('phoneNumber')}. ${t('whatNeed')}. ${t('tellMore')}.`)}><Volume2 size={17}/></button></div><form onSubmit={submitEnquiry}><label>{t('yourName')}<input required minLength={2} value={enquiry.name} onChange={e => setEnquiry({ ...enquiry, name: e.target.value })} placeholder="e.g. Neha Rao"/></label><label>{t('phoneNumber')}<input required minLength={7} type="tel" value={enquiry.phone} onChange={e => setEnquiry({ ...enquiry, phone: e.target.value })} placeholder={t('callBack')}/></label><label>{t('whatNeed')}<select value={enquiry.service} onChange={e => setEnquiry({ ...enquiry, service: e.target.value })}><option value="Phone repair">{t('phoneRepair')}</option><option value="Laptop repair">{t('laptopHelp')}</option><option value="Battery replacement">{t('batteryReplacement')}</option><option value="Screen repair">{t('screenRepair')}</option><option value="Other service">{t('otherService')}</option></select></label><label>{t('locationLandmark')}<input required autoComplete="street-address" maxLength={300} value={enquiry.location} onChange={e => setEnquiry({ ...enquiry, location: e.target.value })} placeholder={t('locationPlaceholder')}/></label><label>{t('tellMore')}<div className="voice-textarea"><textarea ref={enquiryInputRef} required minLength={3} value={enquiry.description} onChange={e => setEnquiry({ ...enquiry, description: e.target.value })} placeholder={t('describePlaceholder')} rows={3}/><button className="enquiry-mic" type="button" onClick={() => startRecording('enquiry')} aria-label={t('micReady')}><Mic size={16}/><span>Wispr</span></button></div>{micMessage && <span className="form-mic-message" role="status">{micMessage}</span>}</label><label>{t('whenWorks')} <span className="optional">{t('optional')}</span><input type="date" value={enquiry.preferred_date} onChange={e => setEnquiry({ ...enquiry, preferred_date: e.target.value })}/></label><button className="primary-wide" type="submit">{t('sendRequest')} <ArrowUpRight size={17}/></button><p className="privacy-note">{t('privacyNote')}</p></form></>}</section>
      </section>}
    </main>

    {tab !== 'discover' && <div className="assistant-dock"><div className="assistant-inner"><div className="assistant-label"><span className="assistant-avatar"><Sparkles size={16}/></span><div><strong>{t('askVyapari')}</strong><small>{t('wisprHint')}</small></div></div><div className="command-box"><textarea ref={inputRef} value={command} onChange={e => setCommand(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void sendCommand() } }} placeholder={t('typeOrDictate')} aria-label={t('askVyapari')} rows={1}/><button className="dock-mic" onClick={() => startRecording()} aria-label={t('micReady')}><Mic size={20}/></button><button className="send-button" disabled={!command.trim() || busy} onClick={() => void sendCommand()} aria-label={t('sendToVyapari')}>{busy ? <span className="spinner"/> : <Send size={17}/>}</button></div>{micMessage && <div className="mic-message" role="status"><AudioLines size={14}/>{micMessage}<button onClick={() => setMicMessage('')} aria-label={t('close')}><X size={14}/></button></div>}{assistantReply && <div className="assistant-reply"><span><Sparkles size={14}/>{assistantReply}</span><button onClick={() => speak(assistantReply)} aria-label={t('readForm')}><Volume2 size={15}/></button><button onClick={() => setAssistantReply('')} aria-label={t('close')}><X size={15}/></button></div>}</div></div>}

    {tab !== 'discover' && <nav className="mobile-nav" aria-label={t('home')}><NavButton icon={<Home/>} label={t('home')} active={tab === 'home'} onClick={() => setTab('home')}/><NavButton icon={<ListChecks/>} label={t('jobs')} active={tab === 'jobs'} onClick={() => setTab('jobs')}/><button className="mobile-mic" onClick={() => startRecording()} aria-label={t('micReady')}><Mic size={22} fill="currentColor"/></button><NavButton icon={<Users/>} label={t('customers')} active={tab === 'customers'} onClick={() => setTab('customers')}/><NavButton icon={<ShoppingBag/>} label={t('addEnquiry')} active={false} onClick={() => setTab('discover')}/></nav>}

    {notice && <div className="toast" role="status"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss"><X size={16}/></button></div>}
    {customerFormOpen && <div className="modal-backdrop" role="presentation"><section className="confirm-modal customer-modal" role="dialog" aria-modal="true" aria-labelledby="customer-title"><button className="modal-close" onClick={() => setCustomerFormOpen(false)} aria-label={t('close')}><X size={19}/></button><div className="confirm-icon"><Users size={22}/></div><p className="eyebrow">{t('addSomeone')}</p><h2 id="customer-title">{t('newCustomer')}</h2><p className="confirm-description">{t('keepSimple')}</p><form onSubmit={submitCustomer}><label>{t('name')}<input required minLength={2} value={newCustomer.name} onChange={e => setNewCustomer({ ...newCustomer, name: e.target.value })} placeholder={t('name')}/></label><label>{t('phoneNumber')} <span className="optional">{t('optional')}</span><input type="tel" value={newCustomer.phone} onChange={e => setNewCustomer({ ...newCustomer, phone: e.target.value })} placeholder={t('phoneNumber')}/></label><label>{t('area')} <span className="optional">{t('optional')}</span><input value={newCustomer.area} onChange={e => setNewCustomer({ ...newCustomer, area: e.target.value })} placeholder={t('area')}/></label><button className="primary-wide" type="submit">{t('addCustomerButton')} <Check size={17}/></button></form></section></div>}
    {paymentJob && <div className="modal-backdrop" role="presentation"><section className="confirm-modal customer-modal" role="dialog" aria-modal="true" aria-labelledby="payment-title"><button className="modal-close" onClick={() => { setPaymentJob(null); setPaymentAmount('') }} aria-label={t('close')}><X size={19}/></button><div className="confirm-icon"><CircleDollarSign size={22}/></div><p className="eyebrow">{t('paymentReceived')}</p><h2 id="payment-title">{t('recordPaymentTitle')}</h2><p className="confirm-description">{paymentJob.customer} · {paymentJob.service}<br/>{t('outstanding')}: {money(paymentJob.pending)}</p><form onSubmit={recordPayment}><label>{t('amountReceived')}<input required type="number" min="0.01" max={paymentJob.pending} step="0.01" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} autoFocus/></label><button className="primary-wide" type="submit" disabled={busy}>{busy ? t('saving') : t('confirmPayment')} <Check size={17}/></button></form></section></div>}
    {pending && <div className="modal-backdrop" role="presentation"><section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><button className="modal-close" onClick={() => setPending(null)} aria-label={t('cancel')}><X size={19}/></button><div className="confirm-icon"><Check size={24}/></div><p className="eyebrow">{t('doubleCheck')}</p><h2 id="confirm-title">{t('goAhead')}</h2><p className="confirm-description">{pending.summary || assistantReply || command}</p><div className="interpretation"><strong>{t('understood')}</strong>{pending.customer_name && <span><b>{t('customer')}</b>{pending.customer_name}</span>}{pending.service && <span><b>{t('service')}</b>{pending.service}</span>}{pending.amount != null && <span><b>{t('payment')}</b>{money(pending.amount)}</span>}<small>{pending.source === 'Claude' ? t('understoodClaude') : t('reviewUnderstanding')}</small></div><button className="primary-wide" onClick={() => void confirmAction()} disabled={busy}>{busy ? t('working') : t('yesGo')} <Check size={17}/></button><button className="cancel-action" onClick={() => { setPending(null); setAssistantReply(language === 'hi' ? 'ठीक है, कोई बदलाव नहीं किया।' : language === 'bn' ? 'ঠিক আছে, কিছু বদলানো হয়নি।' : language === 'kn' ? 'ಸರಿ, ಯಾವುದೇ ಬದಲಾವಣೆ ಮಾಡಿಲ್ಲ.' : 'Okay, I didn’t change anything.') }}>{t('change')}</button></section></div>}
  </div>
}

function NavButton({ icon, label, active, count, onClick }: { icon: React.ReactNode; label: string; active: boolean; count?: number; onClick: () => void }) {
  return <button className={`nav-button ${active ? 'active' : ''}`} onClick={onClick}>{icon}<span>{label}</span>{count ? <i>{count}</i> : null}</button>
}
