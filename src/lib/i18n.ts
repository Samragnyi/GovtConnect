export type SupportedLanguage = "en" | "hi" | "bn";

export const LANGUAGE_OPTIONS: Array<{
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
}> = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
  { code: "bn", label: "Bengali", nativeLabel: "বাংলা" },
];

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
  },
};
