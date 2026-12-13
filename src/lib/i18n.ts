import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE_NAME,
  LANGUAGE_LOCALE_MAP,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  UI_DICTIONARIES,
  createTranslator,
  formatCurrencyInr,
  formatDate,
  formatNumber,
  getDictionary,
  getLocaleTag,
  isSupportedLanguage,
  normalizeLanguage,
  translate,
  translatePlural,
  type BoundTranslator,
  type DictionaryMap,
  type FullUiDictionary,
  type PluralForms,
  type SupportedLanguage,
  type TranslationKey,
  type TranslationVars,
} from "@/lib/locales";

export type {
  BoundTranslator,
  DictionaryMap,
  FullUiDictionary,
  PluralForms,
  SupportedLanguage,
  TranslationKey,
  TranslationVars,
};

export {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE_NAME,
  LANGUAGE_LOCALE_MAP,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  UI_DICTIONARIES,
  createTranslator,
  formatCurrencyInr,
  formatDate,
  formatNumber,
  getDictionary,
  getLocaleTag,
  isSupportedLanguage,
  normalizeLanguage,
  translate,
  translatePlural,
};

export const LANGUAGE_OPTIONS: Array<{
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  speechLocale: string;
}> = [
  { code: "en", label: "English", nativeLabel: "English", speechLocale: "en-IN" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी", speechLocale: "hi-IN" },
  { code: "bn", label: "Bengali", nativeLabel: "বাংলা", speechLocale: "bn-IN" },
];

export function getSpeechLocale(lang: SupportedLanguage): string {
  return LANGUAGE_OPTIONS.find((o) => o.code === lang)?.speechLocale || "en-IN";
}

export function getUi(lang: SupportedLanguage): FullUiDictionary {
  return getDictionary(lang);
}

export interface HomeTranslations {
  nav: {
    home: string;
    exploreSchemes: string;
    categories: string;
    services: string;
    howItWorks: string;
    aboutUs: string;
    login: string;
    register: string;
    dashboard: string;
    assistant: string;
    accessibility: string;
  };
  hero: {
    kicker: string;
    heading: string;
    subtitle: string;
    searchPlaceholder: string;
    searchButton: string;
    primaryCta: string;
    secondaryCta: string;
  };
  sections: {
    categoriesTitle: string;
    categoriesSubtitle: string;
    howItWorksTitle: string;
    howItWorksSubtitle: string;
    featuredTitle: string;
    featuredSubtitle: string;
    stateDiscoveryTitle: string;
    stateDiscoverySubtitle: string;
    updatesTitle: string;
    updatesSubtitle: string;
    trustTitle: string;
    trustSubtitle: string;
  };
  lifeStage: {
    title: string;
    subtitle: string;
    disclaimer: string;
    ageLabel: string;
    agePlaceholder: string;
    circumstancesLabel: string;
    exploreCta: string;
    checkEligibilityCta: string;
    schemesAvailable: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    privacyBanner: string;
    speakButton: string;
    listeningLabel: string;
    stopListeningLabel: string;
    readAloudLabel: string;
    stopSpeakingLabel: string;
    autoSpeakLabel: string;
    placeholder: string;
    askButton: string;
    thinkingLabel: string;
    voiceUnsupported: string;
    responseLangLabel: string;
    welcomeMessage: string;
    starterPrompts: string[];
  };
  accessibility: {
    title: string;
    subtitle: string;
    simplifiedTitle: string;
    simplifiedDesc: string;
    enableSimplified: string;
    disableSimplified: string;
    activeBanner: string;
    quickPathsTitle: string;
    languageTitle: string;
  };
  dashboard: {
    missedBenefitsTitle: string;
    missedBenefitsSubtitle: string;
    suggestedRemindersTitle: string;
    suggestedRemindersSubtitle: string;
    scheduleReminder: string;
    reminderScheduled: string;
    assistedCenterHeading: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, HomeTranslations> = {
  en: {
    nav: {
      home: "Home",
      exploreSchemes: "Explore Schemes",
      categories: "Categories",
      services: "Government Services",
      howItWorks: "How It Works",
      aboutUs: "About Us",
      login: "Login",
      register: "Register",
      dashboard: "Dashboard",
      assistant: "Voice AI Assistant",
      accessibility: "Accessibility",
    },
    hero: {
      kicker: "Independent Indian Citizen Discovery Platform",
      heading: "Discover Government Benefits You May Be Eligible For.",
      subtitle:
        "Find scholarships, financial assistance, healthcare benefits, employment opportunities, and government services based on your needs.",
      searchPlaceholder: "Search by scheme name, benefit, or keyword...",
      searchButton: "Search",
      primaryCta: "Find Benefits For Me",
      secondaryCta: "Explore All Schemes",
    },
    sections: {
      categoriesTitle: "Quick Access Categories",
      categoriesSubtitle:
        "Browse dedicated benefit pathways tailored to life stages, livelihoods, and household needs.",
      howItWorksTitle: "How It Works",
      howItWorksSubtitle:
        "Move from uncertain eligibility to clear, verified official application steps in three straightforward stages.",
      featuredTitle: "Featured Government Schemes",
      featuredSubtitle:
        "Review structured summaries of Central and State schemes with department ownership, coverage, and official portal sources.",
      stateDiscoveryTitle: "Explore Schemes by State & Union Territory",
      stateDiscoverySubtitle:
        "Select any Indian State or Union Territory—or click a region on the map—to inspect Central and State-level benefits.",
      updatesTitle: "Latest Updates & Verification Activity",
      updatesSubtitle:
        "Recently reviewed scheme records, active enrollment cycles, and time-sensitive application guidelines.",
      trustTitle: "Built on Transparency & Official Verification",
      trustSubtitle:
        "GovtConnect is an independent public-interest information platform designed to simplify benefit discovery without collecting sensitive personal identifiers.",
    },
    lifeStage: {
      title: "Life-Stage Discovery Pathways",
      subtitle:
        "Preview discovery categories aligned with your age group and current circumstances—without guessing or sharing sensitive documents.",
      disclaimer:
        "Age highlights relevant discovery categories only and never guarantees eligibility. Final qualification always depends on income, residency, enrollment, and official department rules.",
      ageLabel: "Your Age (Optional)",
      agePlaceholder: "e.g., 21 or 64",
      circumstancesLabel: "Life Circumstances",
      exploreCta: "Explore Category",
      checkEligibilityCta: "Verify Eligibility Rules",
      schemesAvailable: "schemes indexed",
    },
    assistant: {
      title: "Voice-Enabled AI Government Assistant",
      subtitle:
        "Type or speak your question in English, Hindi, or Bengali. Receive grounded answers with scheme IDs, verification status, and spoken playback.",
      privacyBanner:
        "Safety & Privacy Rule: Never speak or type Aadhaar numbers, OTPs, passwords, or bank credentials. GovtConnect automatically blocks sensitive IDs or OTP patterns.",
      speakButton: "Speak Question",
      listeningLabel: "Listening... Speak now",
      stopListeningLabel: "Stop Mic",
      readAloudLabel: "Listen",
      stopSpeakingLabel: "Stop Voice",
      autoSpeakLabel: "Auto-speak replies",
      placeholder: "Ask or speak about a scheme, documents, or nearby BSK/CSC...",
      askButton: "Ask",
      thinkingLabel: "Searching scheme database and verifying eligibility citations...",
      voiceUnsupported:
        "Voice microphone input is not available in this browser. You can still type questions and listen to replies using Read Aloud.",
      responseLangLabel: "Reply & Voice Language",
      welcomeMessage:
        "Welcome to the GovtConnect Voice-Enabled AI Assistant. Speak or type questions about scholarships, healthcare, farmer aid, pensions, required documents, or local assistance centres.",
      starterPrompts: [
        "What scholarships are available for undergraduate students in West Bengal?",
        "Which schemes support small farmers in West Bengal?",
        "Tell me about cashless healthcare coverage like Swasthya Sathi and PM-JAY.",
        "Where can I visit a Bangla Sahayata Kendra (BSK) in Kolkata or Howrah?",
        "What benefits are available for persons with 40% disability?",
      ],
    },
    accessibility: {
      title: "Accessibility & Simplified Citizen Mode",
      subtitle:
        "Customize reading size, reduce visual distractions, switch regional languages, or use larger one-tap citizen tasks.",
      simplifiedTitle: "Simplified Accessibility Mode",
      simplifiedDesc:
        "Enlarges text across every page, increases line spacing and button sizes, reinforces borders, and hides secondary visual distractions.",
      enableSimplified: "Turn On Simplified Mode",
      disableSimplified: "Return to Standard View",
      activeBanner:
        "Simplified Accessibility Mode is active — larger text & distraction-free navigation enabled.",
      quickPathsTitle: "Large-Target Citizen Shortcuts",
      languageTitle: "Preferred Display & Voice Language",
    },
    dashboard: {
      missedBenefitsTitle: "Unexplored Benefits You May Qualify For",
      missedBenefitsSubtitle:
        "Matched against your profile from our verified scheme catalog—not yet saved or added to your application tracker.",
      suggestedRemindersTitle: "Personalized Benefit Reminder Suggestions",
      suggestedRemindersSubtitle:
        "One-click portal verification and renewal reminders based on your profile and matched schemes.",
      scheduleReminder: "Add Reminder",
      reminderScheduled: "Scheduled",
      assistedCenterHeading: "Assisted Application Guidance & Local Centres",
    },
  },
  hi: {
    nav: {
      home: "होम",
      exploreSchemes: "योजनाएं देखें",
      categories: "श्रेणियां",
      services: "सरकारी सेवाएं",
      howItWorks: "यह कैसे काम करता है",
      aboutUs: "हमारे बारे में",
      login: "लॉगिन",
      register: "रजिस्टर",
      dashboard: "डैशबोर्ड",
      assistant: "वॉयस AI सहायक",
      accessibility: "सुगम्यता मोड",
    },
    hero: {
      kicker: "स्वतंत्र भारतीय नागरिक लाभ खोज मंच",
      heading: "उन सरकारी योजनाओं को जानें जिनके लिए आप पात्र हो सकते हैं।",
      subtitle:
        "अपनी आवश्यकताओं के अनुसार छात्रवृत्ति, वित्तीय सहायता, स्वास्थ्य लाभ, रोजगार के अवसर और सरकारी सेवाएं खोजें।",
      searchPlaceholder: "योजना का नाम, लाभ या कीवर्ड से खोजें...",
      searchButton: "खोजें",
      primaryCta: "मेरे लिए लाभ खोजें",
      secondaryCta: "सभी योजनाएं देखें",
    },
    sections: {
      categoriesTitle: "त्वरित श्रेणी खोज",
      categoriesSubtitle:
        "छात्रों, महिलाओं, किसानों, वरिष्ठ नागरिकों और परिवारों के लिए प्रमुख योजना श्रेणियां।",
      howItWorksTitle: "यह कैसे काम करता है",
      howItWorksSubtitle:
        "तीन सरल चरणों में अपनी पात्रता जांचें और आधिकारिक पोर्टल तक पहुंचें।",
      featuredTitle: "प्रमुख सरकारी योजनाएं",
      featuredSubtitle:
        "विभाग, लाभ सारांश, पात्रता और आधिकारिक स्रोत के साथ सत्यापित योजना विवरण।",
      stateDiscoveryTitle: "राज्य के अनुसार योजनाएं खोजें",
      stateDiscoverySubtitle:
        "केंद्रीय और राज्य-स्तरीय लाभ देखने के लिए भारत के मानचित्र या सूची से अपना राज्य चुनें।",
      updatesTitle: "नवीनतम अपडेट और सत्यापन",
      updatesSubtitle:
        "हाल ही में समीक्षित योजनाएं, सक्रिय आवेदन चक्र और महत्वपूर्ण समय-सीमाएं।",
      trustTitle: "पारदर्शिता और आधिकारिक स्रोतों पर आधारित",
      trustSubtitle:
        "GovtConnect एक स्वतंत्र सूचना मंच है। सभी आवेदन केवल आधिकारिक सरकारी पोर्टलों के माध्यम से होते हैं।",
    },
    lifeStage: {
      title: "जीवन-चरण के अनुसार योजना खोज",
      subtitle:
        "संवेदनशील दस्तावेज साझा किए बिना अपनी आयु वर्ग और परिस्थिति के अनुसार उपयोगी योजना श्रेणियां देखें।",
      disclaimer:
        "आयु केवल संभावित श्रेणियां सुझाती है और कभी भी स्वतः पात्रता की गारंटी नहीं देती। अंतिम पात्रता आय, निवास और सरकारी नियमों पर निर्भर करती है।",
      ageLabel: "आपकी आयु (वैकल्पिक)",
      agePlaceholder: "जैसे 21 या 64",
      circumstancesLabel: "जीवन स्थिति चुनें",
      exploreCta: "श्रेणी देखें",
      checkEligibilityCta: "पात्रता जांचें",
      schemesAvailable: "योजनाएं उपलब्ध",
    },
    assistant: {
      title: "वॉयस-सक्षम AI सरकारी सहायक",
      subtitle:
        "अंग्रेजी, हिंदी या बांग्ला में बोलकर या लिखकर प्रश्न पूछें और सत्यापित योजनाओं की जानकारी सुनें।",
      privacyBanner:
        "सुरक्षा नियम: चैट या वॉयस में कभी भी आधार नंबर, ओटीपी, पासवर्ड या बैंक विवरण न दें।",
      speakButton: "बोलकर पूछें",
      listeningLabel: "सुन रहा है... अभी बोलें",
      stopListeningLabel: "माइक रोकें",
      readAloudLabel: "सुनें",
      stopSpeakingLabel: "आवाज रोकें",
      autoSpeakLabel: "उत्तर अपने आप बोलें",
      placeholder: "योजना, दस्तावेज या नजदीकी सहायता केंद्र के बारे में पूछें...",
      askButton: "पूछें",
      thinkingLabel: "योजना डेटाबेस और पात्रता विवरण जांचा जा रहा है...",
      voiceUnsupported:
        "इस ब्राउज़र में माइक्रोफ़ोन वॉयस इनपुट समर्थित नहीं है। आप प्रश्न टाइप कर सकते हैं और उत्तर सुन सकते हैं।",
      responseLangLabel: "उत्तर और आवाज की भाषा",
      welcomeMessage:
        "GovtConnect वॉयस AI सहायक में स्वागत है। आप छात्रवृत्ति, स्वास्थ्य सेवा, किसान सहायता, पेंशन, दस्तावेज या नजदीकी बीएसके/सीएससी केंद्र के बारे में पूछ सकते हैं।",
      starterPrompts: [
        "पश्चिम बंगाल में कॉलेज छात्रों के लिए कौन सी छात्रवृत्ति उपलब्ध है?",
        "छोटे किसानों के लिए कौन सी सरकारी योजनाएं हैं?",
        "स्वास्थ्य साथी और आयुष्मान भारत पीएम-जेएवाई के बारे में बताएं।",
        "कोलकाता या हावड़ा में बांग्ला सहायता केंद्र (BSK) कहां है?",
        "40% दिव्यांग नागरिकों के लिए कौन से लाभ उपलब्ध हैं?",
      ],
    },
    accessibility: {
      title: "सुगम्यता और सरल नागरिक मोड",
      subtitle:
        "पढ़ने के लिए बड़ा टेक्स्ट चुनें, अनावश्यक दृश्य हटाएं और अपनी पसंदीदा भाषा सेट करें।",
      simplifiedTitle: "सरल सुगम्यता मोड",
      simplifiedDesc:
        "हर पृष्ठ पर अक्षरों को बड़ा करता है, बटन और पंक्तियों में स्पष्ट दूरी जोड़ता है और भटकाव कम करता है।",
      enableSimplified: "सरल मोड चालू करें",
      disableSimplified: "सामान्य दृश्य पर लौटें",
      activeBanner:
        "सरल सुगम्यता मोड सक्रिय है — बड़ा टेक्स्ट और आसान नेविगेशन चालू है।",
      quickPathsTitle: "आसान नागरिक त्वरित विकल्प",
      languageTitle: "प्रदर्शन और वॉयस भाषा चुनें",
    },
    dashboard: {
      missedBenefitsTitle: "छूटी हुई संभावित लाभ योजनाएं",
      missedBenefitsSubtitle:
        "आपकी प्रोफ़ाइल से मेल खाने वाली योजनाएं जिन्हें आपने अभी तक सहेजा या ट्रैक नहीं किया है।",
      suggestedRemindersTitle: "व्यक्तिगत योजना अनुस्मारक सुझाव",
      suggestedRemindersSubtitle:
        "आपकी प्रोफ़ाइल और लक्षित योजनाओं के आधार पर एक-क्लिक पोर्टल जांच अनुस्मारक।",
      scheduleReminder: "रिमाइंडर जोड़ें",
      reminderScheduled: "जुड़ गया",
      assistedCenterHeading: "आवेदन सहायता मार्गदर्शन और नजदीकी केंद्र",
    },
  },
  bn: {
    nav: {
      home: "হোম",
      exploreSchemes: "প্রকল্প খুঁজুন",
      categories: "বিভাগসমূহ",
      services: "সরকারি পরিষেবা",
      howItWorks: "কিভাবে কাজ করে",
      aboutUs: "আমাদের সম্পর্কে",
      login: "লগইন",
      register: "রেজিস্টার",
      dashboard: "ড্যাশবোর্ড",
      assistant: "ভয়েস AI সহায়ক",
      accessibility: "সহজ মোড",
    },
    hero: {
      kicker: "স্বাধীন নাগরিক সরকারি সুবিধা অনুসন্ধান প্ল্যাটফর্ম",
      heading: "আপনি যে সরকারি সুবিধাগুলির জন্য যোগ্য হতে পারেন তা খুঁজুন।",
      subtitle:
        "আপনার প্রয়োজন অনুযায়ী বৃত্তি, আর্থিক সহায়তা, স্বাস্থ্যসেবা, কর্মসংস্থান ও সরকারি পরিষেবা সহজেই খুঁজে নিন।",
      searchPlaceholder: "প্রকল্পের নাম, সুবিধা বা কীওয়ার্ড লিখুন...",
      searchButton: "খুঁজুন",
      primaryCta: "আমার জন্য সুবিধা খুঁজুন",
      secondaryCta: "সমস্ত প্রকল্প দেখুন",
    },
    sections: {
      categoriesTitle: "বিভাগ অনুযায়ী দ্রুত অনুসন্ধান",
      categoriesSubtitle:
        "ছাত্রছাত্রী, মহিলা, প্রবীণ নাগরিক, কৃষক এবং পরিবারের জন্য নির্ধারিত সরকারি প্রকল্পসমূহ।",
      howItWorksTitle: "কিভাবে কাজ করে",
      howItWorksSubtitle:
        "তিনটি সহজ ধাপে নিজের যোগ্যতা যাচাই করুন এবং সরকারি পোর্টালের মাধ্যমে আবেদন শিখুন।",
      featuredTitle: "উল্লেখযোগ্য সরকারি প্রকল্প",
      featuredSubtitle:
        "দপ্তরের নাম, সুবিধার সারসংক্ষেপ, যোগ্যতা ও সরকারি উৎসসহ প্রকল্পের বিবরণ।",
      stateDiscoveryTitle: "রাজ্য অনুযায়ী প্রকল্প অনুসন্ধান",
      stateDiscoverySubtitle:
        "কেন্দ্রীয় ও রাজ্য স্তরের সুবিধা দেখতে মানচিত্র বা তালিকা থেকে আপনার রাজ্য বেছে নিন।",
      updatesTitle: "সাম্প্রতিক আপডেট ও যাচাইকরণ",
      updatesSubtitle:
        "সম্প্রতি যাচাইকৃত প্রকল্প, চলমান আবেদন প্রক্রিয়া ও সময়সীমা সংক্রান্ত তথ্য।",
      trustTitle: "স্বচ্ছতা ও সরকারি উৎসের ওপর প্রতিষ্ঠিত",
      trustSubtitle:
        "GovtConnect একটি স্বাধীন তথ্য প্ল্যাটফর্ম। আবেদন সর্বদা সংশ্লিষ্ট সরকারি পোর্টালের মাধ্যমেই সম্পন্ন হয়।",
    },
    lifeStage: {
      title: "জীবনের ধাপ অনুযায়ী প্রকল্প অনুসন্ধান",
      subtitle:
        "কোনো সংবেদনশীল নথি ছাড়াই আপনার বয়স ও বর্তমান পরিস্থিতির সাথে মানানসই সরকারি বিভাগগুলি দেখুন।",
      disclaimer:
        "শুধুমাত্র বয়স থেকে কখনোই যোগ্যতা নিশ্চিত করা হয় না। চূড়ান্ত যোগ্যতা আয়, বসবাস ও সরকারি দপ্তরের নিয়মের ওপর নির্ভর করে।",
      ageLabel: "আপনার বয়স (ঐচ্ছিক)",
      agePlaceholder: "যেমন ২১ বা ৬৪",
      circumstancesLabel: "জীবনের বর্তমান পরিস্থিতি",
      exploreCta: "বিভাগ দেখুন",
      checkEligibilityCta: "যোগ্যতা যাচাই করুন",
      schemesAvailable: "টি প্রকল্প",
    },
    assistant: {
      title: "ভয়েস-সক্ষম AI সরকারি সহায়ক",
      subtitle:
        "ইংরেজি, হিন্দি বা বাংলায় বলে বা লিখে প্রশ্ন করুন এবং যাচাইকৃত প্রকল্পের উত্তর শুনুন।",
      privacyBanner:
        "নিরাপত্তা নিয়ম: এখানে কখনোই আধার নম্বর, ওটিপি, পাসওয়ার্ড বা ব্যাংকের তথ্য দেবেন না।",
      speakButton: "বলে প্রশ্ন করুন",
      listeningLabel: "শুনছি... এখন বলুন",
      stopListeningLabel: "মাইক থামান",
      readAloudLabel: "শুনুন",
      stopSpeakingLabel: "থামান",
      autoSpeakLabel: "উত্তর স্বয়ংক্রিয়ভাবে শোনান",
      placeholder: "প্রকল্প, প্রয়োজনীয় নথি বা কাছাকাছি বাংলা সহায়তা কেন্দ্র সম্পর্কে জিজ্ঞাসা করুন...",
      askButton: "জিজ্ঞাসা করুন",
      thinkingLabel: "প্রকল্প তালিকা ও যোগ্যতা তথ্য যাচাই করা হচ্ছে...",
      voiceUnsupported:
        "এই ব্রাউজারে ভয়েস মাইক্রোফোন সাপোর্ট নেই। আপনি লিখে প্রশ্ন করতে ও উত্তর শুনতে পারবেন।",
      responseLangLabel: "উত্তর ও ভয়েস ভাষা",
      welcomeMessage:
        "GovtConnect ভয়েস AI সহায়কে স্বাগতম। শিক্ষাবৃত্তি, স্বাস্থ্যসাথী, কৃষক বন্ধু, পেনশন, নথি বা বাংলা সহায়তা কেন্দ্র সম্পর্কে প্রশ্ন করুন।",
      starterPrompts: [
        "পশ্চিমবঙ্গের কলেজ ছাত্রছাত্রীদের জন্য কী কী বৃত্তি আছে?",
        "ছোট কৃষকদের জন্য কোন সরকারি প্রকল্প রয়েছে?",
        "স্বাস্থ্যসাথী ও আয়ুষ্মান ভারত পিএম-জেএওয়াই প্রকল্প সম্পর্কে বলুন।",
        "কলকাতা বা হাওড়ায় বাংলা সহায়তা কেন্দ্র (BSK) কোথায় আছে?",
        "৪০% বিশেষভাবে সক্ষম নাগরিকদের জন্য কী কী সুবিধা আছে?",
      ],
    },
    accessibility: {
      title: "সহজ ব্যবহার ও অ্যাক্সেসিবিলিটি মোড",
      subtitle:
        "বড় অক্ষর, স্পষ্ট বাটন, কম জটিলতা এবং পছন্দের আঞ্চলিক ভাষা বেছে নিন।",
      simplifiedTitle: "সরলীকৃত অ্যাক্সেসিবিলিটি মোড",
      simplifiedDesc:
        "সব পৃষ্ঠায় লেখা বড় করে, লাইনের ফাঁক ও বাটন স্পষ্ট করে এবং অপ্রয়োজনীয় অংশ লুকিয়ে রাখে।",
      enableSimplified: "সহজ মোড চালু করুন",
      disableSimplified: "সাধারণ মোডে ফিরুন",
      activeBanner:
        "সহজ অ্যাক্সেসিবিলিটি মোড চালু আছে — বড় লেখা ও সহজ নেভিগেশন সক্রিয়।",
      quickPathsTitle: "বড় বাটনে নাগরিক শর্টকাট",
      languageTitle: "পছন্দের ভাষা নির্বাচন করুন",
    },
    dashboard: {
      missedBenefitsTitle: "অদেখা সম্ভাব্য সরকারি সুবিধা",
      missedBenefitsSubtitle:
        "আপনার প্রোফাইলের সাথে মানানসই প্রকল্প যা এখনো সংরক্ষণ বা ট্র্যাক করা হয়নি।",
      suggestedRemindersTitle: "ব্যক্তিগত রিমাইন্ডার প্রস্তাবনা",
      suggestedRemindersSubtitle:
        "আপনার প্রোফাইল ও প্রাসঙ্গিক প্রকল্প অনুযায়ী এক-ক্লিক পোর্টাল যাচাই রিমাইন্ডার।",
      scheduleReminder: "রিমাইন্ডার যোগ করুন",
      reminderScheduled: "যোগ হয়েছে",
      assistedCenterHeading: "আবেদন সহায়তা ও নিকটস্থ সহায়তা কেন্দ্র",
    },
  },
};
