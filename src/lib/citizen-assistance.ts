import type {
  EligibilityResult,
  ReminderItem,
  Scheme,
  SchemeApplication,
  ServiceCenter,
  UserProfile,
} from "@/lib/types";
import type { SupportedLanguage } from "@/lib/i18n";
import {
  localizeScheme,
  localizeServiceCenter,
  localizeStateName,
} from "@/lib/locales/helpers";
import { isSchemeCompatibleWithProfileGender } from "@/lib/scheme-search";

export type LifeStageId =
  | "school_college"
  | "youth_career"
  | "women_family"
  | "farmer_rural"
  | "entrepreneur_shg"
  | "senior_citizen"
  | "disability_support";

export interface LifeStageRecommendation {
  id: LifeStageId;
  categorySlug: string;
  schemesFilterHref: string;
  eligibilityHref: string;
  title: Record<SupportedLanguage, string>;
  summary: Record<SupportedLanguage, string>;
  whySuggested: Record<SupportedLanguage, string>;
  matchingSchemeCount: number;
}

export interface LifeStageInput {
  age: number | null;
  isStudent?: boolean;
  isFarmer?: boolean;
  isEntrepreneur?: boolean;
  hasDisability?: boolean;
  gender?: string;
  residenceType?: string;
}

export interface MissedBenefitItem {
  evaluation: EligibilityResult;
  priorityReason: string;
  nextStepLabel: string;
  checklistHref: string;
}

export interface AssistedGuidancePlan {
  simpleSteps: Array<{
    stepNumber: number;
    title: string;
    detail: string;
  }>;
  recommendedCenters: ServiceCenter[];
  centerNote: string;
  checklistHref: string;
}

export interface SuggestedReminder {
  key: string;
  scheme_id: string | null;
  scheme_name: string | null;
  title: string;
  message: string;
  due_date: string | null;
  reason: string;
}

const LIFE_STAGE_CATALOG: Array<
  Omit<LifeStageRecommendation, "matchingSchemeCount"> & {
    matchesCategory: (s: Scheme) => boolean;
  }
> = [
  {
    id: "school_college",
    categorySlug: "scholarships",
    schemesFilterHref: "/categories/scholarships",
    eligibilityHref: "/eligibility?category=scholarships",
    title: {
      en: "Students & Academic Support",
      hi: "छात्र और शैक्षिक सहायता",
      bn: "শিক্ষার্থী ও শিক্ষাবৃত্তি সহায়তা",
    },
    summary: {
      en: "Explore pre-matric/post-matric scholarships, tuition waivers, and education credit pathways.",
      hi: "प्री-मैट्रिक/पोस्ट-मैट्रिक छात्रवृत्ति, शुल्क सहायता और शिक्षा ऋण विकल्प देखें।",
      bn: "প্রি-ম্যাট্রিক/পোস্ট-ম্যাট্রিক বৃত্তি, টিউশন সহায়তা ও শিক্ষা ঋণ পথ খুঁজুন।",
    },
    whySuggested: {
      en: "Suggested for learners or ages 13–28; enrollment and income caps still apply.",
      hi: "13–28 आयु वर्ग या विद्यार्थियों के लिए सुझाव; नामांकन व आय सीमा की जांच आवश्यक है।",
      bn: "১৩–২৮ বছর বয়সী বা শিক্ষার্থীদের জন্য প্রস্তাবিত; ভর্তি ও আয়ের শর্ত প্রযোজ্য।",
    },
    matchesCategory: (s) =>
      s.category === "scholarships" || s.scheme_id === "WB-WCD-KANYASHREE-001",
  },
  {
    id: "youth_career",
    categorySlug: "employment-skills",
    schemesFilterHref: "/categories/employment-skills",
    eligibilityHref: "/eligibility?category=employment-skills",
    title: {
      en: "Skill Training & Employment Pathways",
      hi: "कौशल प्रशिक्षण और रोजगार मार्ग",
      bn: "দক্ষতা প্রশিক্ষণ ও কর্মসংস্থান",
    },
    summary: {
      en: "Discover certified vocational courses, job-readiness stipends, and placement centres.",
      hi: "प्रमाणित व्यावसायिक प्रशिक्षण, रोजगार सहायता और करियर केंद्र देखें।",
      bn: "ভোকেশনাল প্রশিক্ষণ, কর্মসংস্থান সহায়তা ও প্লেসমেন্ট পরিষেবা দেখুন।",
    },
    whySuggested: {
      en: "Relevant for ages 18–45 exploring training or work; qualification varies by program.",
      hi: "18–45 आयु वर्ग के नौकरी या कौशल खोज रहे नागरिकों के लिए उपयोगी; नियम प्रत्येक योजना पर निर्भर हैं।",
      bn: "১৮–৪৫ বছর বয়সী চাকরি বা প্রশিক্ষণপ্রার্থীদের জন্য প্রাসঙ্গিক; শর্ত আলাদা হতে পারে।",
    },
    matchesCategory: (s) => s.category === "employment-skills",
  },
  {
    id: "women_family",
    categorySlug: "women-child",
    schemesFilterHref: "/categories/women-child",
    eligibilityHref: "/eligibility?category=women-child",
    title: {
      en: "Women, Girl-Child & Family Welfare",
      hi: "महिला, बालिका और परिवार कल्याण",
      bn: "নারী, কন্যা ও পরিবার কল্যাণ",
    },
    summary: {
      en: "Review direct household transfers, girl-child incentives, and family support programs.",
      hi: "प्रत्यक्ष वित्तीय सहायता, बालिका प्रोत्साहन और परिवार कल्याण योजनाएं देखें।",
      bn: "সরাসরি আর্থিক সহায়তা, কন্যাশিশু প্রকল্প ও পারিবারিক কল্যাণ সুবিধা দেখুন।",
    },
    whySuggested: {
      en: "Highlights women and household welfare categories; residency and exclusion rules apply.",
      hi: "महिला और परिवार कल्याण श्रेणियां दिखाता है; निवास व अन्य शर्तों का सत्यापन आवश्यक है।",
      bn: "নারী ও পরিবার কল্যাণ বিভাগ তুলে ধরে; বসবাস ও সরকারি শর্ত যাচাই আবশ্যক।",
    },
    matchesCategory: (s) =>
      s.category === "women-child" || s.gender_requirement === "Female",
  },
  {
    id: "farmer_rural",
    categorySlug: "farmers",
    schemesFilterHref: "/categories/farmers",
    eligibilityHref: "/eligibility?category=farmers",
    title: {
      en: "Farmers & Agricultural Support",
      hi: "किसान और कृषि सहायता",
      bn: "কৃষক ও কৃষি সহায়তা",
    },
    summary: {
      en: "Browse crop-cycle cash assistance, landholder transfers, and agricultural service desks.",
      hi: "फसल-चक्र नकद सहायता, भूमिधारक लाभ और कृषि सहायता केंद्र देखें।",
      bn: "ফসল-চক্র ভিত্তিক আর্থিক সহায়তা, কৃষক ভাতা ও কৃষি সহায়তা দেখুন।",
    },
    whySuggested: {
      en: "Relevant to agricultural households; cultivable land or bargadar records must be verified.",
      hi: "कृषि परिवारों के लिए उपयोगी; भूमि अभिलेख या बटाईदार प्रमाण पत्र की जांच आवश्यक है।",
      bn: "কৃষি পরিবারের জন্য প্রাসঙ্গিক; জমির রেকর্ড বা বর্গাদার নথি যাচাই করতে হবে।",
    },
    matchesCategory: (s) => s.category === "farmers",
  },
  {
    id: "entrepreneur_shg",
    categorySlug: "housing-finance",
    schemesFilterHref: "/categories/entrepreneurs-msme",
    eligibilityHref: "/eligibility?category=housing-finance",
    title: {
      en: "Micro-Enterprise, SHG & Housing Aid",
      hi: "सूक्ष्म व्यवसाय, एसएचजी और आवास सहायता",
      bn: "ক্ষুদ্র ব্যবসা, স্বনির্ভর গোষ্ঠী ও আবাসন",
    },
    summary: {
      en: "Explore collateral-free MUDRA credit, urban SHG support, and affordable housing subsidies.",
      hi: "मुद्रा ऋण, शहरी स्वयं सहायता समूह लाभ और आवास सब्सिडी देखें।",
      bn: "মুদ্রা ঋণ, স্বনির্ভর গোষ্ঠী সহায়তা ও আবাসন ভর্তুকি প্রকল্প খুঁজুন।",
    },
    whySuggested: {
      en: "Shown for self-employed or household housing exploration; asset & income rules apply.",
      hi: "स्वरोजगार और आवास सहायता खोज के लिए प्रदर्शित; आय व संपत्ति नियम लागू होते हैं।",
      bn: "স্বনির্ভর ও আবাসন সহায়তার জন্য প্রদর্শিত; আয় ও সম্পত্তির নিয়ম প্রযোজ্য।",
    },
    matchesCategory: (s) =>
      s.category === "housing-finance" ||
      /MUDRA|SHG|Self-Employed/i.test(
        `${s.name} ${s.occupation_requirement} ${s.description}`
      ),
  },
  {
    id: "senior_citizen",
    categorySlug: "senior-citizens",
    schemesFilterHref: "/categories/senior-citizens",
    eligibilityHref: "/eligibility?category=senior-citizens",
    title: {
      en: "Senior Citizens & Pension Security",
      hi: "वरिष्ठ नागरिक और पेंशन सुरक्षा",
      bn: "প্রবীণ নাগরিক ও পেনশন সুরক্ষা",
    },
    summary: {
      en: "View monthly old-age pension channels and 70+ senior healthcare protection pathways.",
      hi: "मासिक वृद्धावस्था पेंशन और वरिष्ठ नागरिक स्वास्थ्य सुरक्षा विकल्प देखें।",
      bn: "মাসিক বার্ধক্য পেনশন ও প্রবীণ নাগরিক স্বাস্থ্য সুরক্ষা প্রকল্প দেখুন।",
    },
    whySuggested: {
      en: "Age 60+ indicates pension/health categories to inspect; BPL/income status still governs final eligibility.",
      hi: "60+ आयु केवल श्रेणी सुझाव देती है; अंतिम पात्रता बीपीएल/आय और आधिकारिक नियमों पर निर्भर है।",
      bn: "৬০+ বয়স কেবল বিভাগ নির্দেশ করে; চূড়ান্ত যোগ্যতা বিপিএল/আয় ও সরকারি নিয়মের ওপর নির্ভরশীল।",
    },
    matchesCategory: (s) =>
      s.category === "senior-citizens" ||
      s.scheme_id === "IN-NHA-PMJAY-008",
  },
  {
    id: "disability_support",
    categorySlug: "disability",
    schemesFilterHref: "/categories/disability",
    eligibilityHref: "/eligibility?category=disability",
    title: {
      en: "Persons with Disabilities & UDID Support",
      hi: "दिव्यांगजन सहायता और यूडीआईडी",
      bn: "বিশেষভাবে সক্ষম নাগরিক ও ইউডিআইডি সহায়তা",
    },
    summary: {
      en: "Check benchmark disability pensions, assistive devices, and relaxed scholarship norms.",
      hi: "दिव्यांग पेंशन, सहायक उपकरण और छात्रवृत्ति छूट नियमों की जांच करें।",
      bn: "প্রতিবন্ধী পেনশন, সহায়ক সরঞ্জাম ও বিশেষ শিক্ষাবৃত্তির নিয়ম দেখুন।",
    },
    whySuggested: {
      en: "Relevant where a medical board UDID / 40%+ benchmark certificate applies.",
      hi: "चिकित्सा बोर्ड द्वारा जारी 40%+ दिव्यांग प्रमाण पत्र होने पर प्रासंगिक।",
      bn: "মেডিকেল বোর্ডের ৪০%+ প্রতিবন্ধী শংসাপত্র প্রযোজ্য হলে দেখুন।",
    },
    matchesCategory: (s) => s.category === "disability",
  },
];

/**
 * Recommends discovery categories based on age and life circumstances.
 * Never assumes eligibility from age alone — always returns category pathways for verification.
 */
export function getLifeStageRecommendations(
  input: LifeStageInput,
  allSchemes: Scheme[]
): LifeStageRecommendation[] {
  const age = input.age;
  const scoreMap = new Map<LifeStageId, number>();

  for (const item of LIFE_STAGE_CATALOG) {
    scoreMap.set(item.id, 1);
  }

  if (age !== null && !Number.isNaN(age)) {
    if (age >= 13 && age <= 26) {
      scoreMap.set("school_college", (scoreMap.get("school_college") || 0) + 5);
    }
    if (age >= 18 && age <= 40) {
      scoreMap.set("youth_career", (scoreMap.get("youth_career") || 0) + 4);
      scoreMap.set("entrepreneur_shg", (scoreMap.get("entrepreneur_shg") || 0) + 2);
    }
    if (age >= 25 && age <= 59) {
      scoreMap.set("women_family", (scoreMap.get("women_family") || 0) + 3);
      scoreMap.set("entrepreneur_shg", (scoreMap.get("entrepreneur_shg") || 0) + 3);
    }
    if (age >= 60) {
      scoreMap.set("senior_citizen", (scoreMap.get("senior_citizen") || 0) + 6);
    }
  } else {
    // Balanced default ordering when age is not specified
    scoreMap.set("school_college", 4);
    scoreMap.set("women_family", 4);
    scoreMap.set("farmer_rural", 3);
    scoreMap.set("senior_citizen", 3);
  }

  if (input.isStudent) {
    scoreMap.set("school_college", (scoreMap.get("school_college") || 0) + 6);
  }
  if (input.isFarmer) {
    scoreMap.set("farmer_rural", (scoreMap.get("farmer_rural") || 0) + 6);
  }
  if (input.isEntrepreneur) {
    scoreMap.set("entrepreneur_shg", (scoreMap.get("entrepreneur_shg") || 0) + 6);
    scoreMap.set("youth_career", (scoreMap.get("youth_career") || 0) + 2);
  }
  if (input.hasDisability) {
    scoreMap.set("disability_support", (scoreMap.get("disability_support") || 0) + 8);
  }
  if (input.gender?.toLowerCase() === "female") {
    scoreMap.set("women_family", (scoreMap.get("women_family") || 0) + 4);
  }
  if (input.residenceType === "rural") {
    scoreMap.set("farmer_rural", (scoreMap.get("farmer_rural") || 0) + 2);
  }

  const normalizedGender = (input.gender || "").trim().toLowerCase();
  const excludeWomenStage =
    normalizedGender === "male" || normalizedGender === "other";

  return [...LIFE_STAGE_CATALOG]
    .filter((item) => !(excludeWomenStage && item.id === "women_family"))
    .sort((a, b) => (scoreMap.get(b.id) || 0) - (scoreMap.get(a.id) || 0))
    .slice(0, 4)
    .map((item) => ({
      id: item.id,
      categorySlug: item.categorySlug,
      schemesFilterHref: item.schemesFilterHref,
      eligibilityHref: item.eligibilityHref,
      title: item.title,
      summary: item.summary,
      whySuggested: item.whySuggested,
      matchingSchemeCount: allSchemes.filter(
        (s) =>
          item.matchesCategory(s) &&
          isSchemeCompatibleWithProfileGender(s, input.gender)
      ).length,
    }));
}

/**
 * Finds potentially eligible schemes that the user has not yet saved or added to applications.
 */
export function discoverMissedBenefits(
  evaluations: EligibilityResult[],
  savedSchemeIds: string[],
  applications: SchemeApplication[],
  limit = 4,
  language: SupportedLanguage = "en"
): MissedBenefitItem[] {
  const hi = language === "hi";
  const bn = language === "bn";
  const exploredIds = new Set<string>([
    ...savedSchemeIds,
    ...applications.map((a) => a.scheme_id),
  ]);

  const candidates = evaluations.filter(
    (item) =>
      !exploredIds.has(item.scheme.scheme_id) &&
      (item.status === "eligible" || item.status === "potential")
  );

  return candidates.slice(0, limit).map((evaluation) => {
    const locScheme = localizeScheme(evaluation.scheme, language);
    const dispState = localizeStateName(evaluation.scheme.state_coverage, language);
    const firstMatched =
      evaluation.matchedRules[0] ||
      (hi
        ? `${dispState} के नागरिकों के लिए लागू`
        : bn
        ? `${dispState}-এর নাগরিকদের জন্য প্রযোজ্য`
        : `Covers ${evaluation.scheme.state_coverage} citizens`);
    const nextCheck =
      evaluation.status === "eligible"
        ? hi
          ? "दस्तावेज तैयार करें और पोर्टल तिथि जांचें"
          : bn
          ? "নথিপত্র প্রস্তুত করুন এবং পোর্টালের সময়সীমা যাচাই করুন"
          : "Prepare documents & verify portal window"
        : evaluation.verifyConditions[0] ||
          (hi
            ? "आधिकारिक शर्तों की पुष्टि करें"
            : bn
            ? "সরকারি শর্তাবলি নিশ্চিত করুন"
            : "Confirm additional official conditions");

    return {
      evaluation: {
        ...evaluation,
        scheme: locScheme,
      },
      priorityReason:
        evaluation.status === "eligible"
          ? hi
            ? `उच्च प्रोफ़ाइल मिलान (${evaluation.score}%) — ${firstMatched}`
            : bn
            ? `উচ্চ প্রোফাইল সামঞ্জস্য (${evaluation.score}%) — ${firstMatched}`
            : `High profile alignment (${evaluation.score}%) — ${firstMatched}`
          : hi
          ? `अनदेखा संभावित लाभ (${evaluation.score}%) — ${firstMatched}`
          : bn
          ? `অন্বেষিত হয়নি এমন সম্ভাব্য সুবিধা (${evaluation.score}%) — ${firstMatched}`
          : `Unexplored potential benefit (${evaluation.score}%) — ${firstMatched}`,
      nextStepLabel: nextCheck,
      checklistHref: `/documents?scheme=${encodeURIComponent(
        evaluation.scheme.scheme_id
      )}`,
    };
  });
}

/**
 * Generates plain-language assisted application guidance paired with relevant public facilitation centres.
 */
export function getAssistedGuidance(
  scheme: Scheme,
  allCenters: ServiceCenter[],
  userState?: string,
  userDistrict?: string,
  language: SupportedLanguage = "en"
): AssistedGuidancePlan {
  const hi = language === "hi";
  const bn = language === "bn";
  const locScheme = localizeScheme(scheme, language);
  const dispState = localizeStateName(scheme.state_coverage, language);
  const targetState =
    scheme.state_coverage !== "All India"
      ? scheme.state_coverage
      : userState || "West Bengal";

  const rankedCenters = [...allCenters].sort((a, b) => {
    const aScore =
      (userDistrict && a.district.toLowerCase() === userDistrict.toLowerCase()
        ? 4
        : 0) +
      (a.state.toLowerCase() === targetState.toLowerCase() ? 3 : 0) +
      (a.verification_status === "verified_official" ? 1 : 0);
    const bScore =
      (userDistrict && b.district.toLowerCase() === userDistrict.toLowerCase()
        ? 4
        : 0) +
      (b.state.toLowerCase() === targetState.toLowerCase() ? 3 : 0) +
      (b.verification_status === "verified_official" ? 1 : 0);
    return bScore - aScore;
  });

  const recommendedCenters = rankedCenters
    .slice(0, 3)
    .map((c) => localizeServiceCenter(c, language));
  const mandatoryDocs = locScheme.required_documents
    .filter((d) => d.mandatory)
    .slice(0, 3)
    .map((d) => d.name)
    .join(", ");

  const simpleSteps = hi
    ? [
        {
          stepNumber: 1,
          title: "बिना अनुमान लगाए पात्रता जांचें",
          detail: `आवेदन करने से पहले ${locScheme.name} (${dispState}) के आधिकारिक नियमों जैसे आय, आयु और श्रेणी मानदंडों की जांच करें।`,
        },
        {
          stepNumber: 2,
          title: "प्रमाण पत्र पहले से तैयार रखें",
          detail: mandatoryDocs
            ? `${mandatoryDocs} की साफ प्रतियां तैयार रखें। किसी भी अनधिकृत वेबसाइट पर बैंक पिन या ओटीपी साझा न करें।`
            : "आवश्यक दस्तावेजों की सूची देखें और जांचें कि किसी प्रमाण पत्र के नवीनीकरण की आवश्यकता तो नहीं है।",
        },
        {
          stepNumber: 3,
          title: "ऑनलाइन पोर्टल या सहायता केंद्र चुनें",
          detail: scheme.official_url
            ? `सीधे ${locScheme.official_source} (${scheme.official_url}) के माध्यम से आवेदन करें, या सूचीबद्ध BSK / CSC केंद्र पर सहायता लें।`
            : "चूंकि कोई सत्यापित ऑनलाइन पोर्टल लिंक उपलब्ध नहीं है, आधिकारिक आवेदन हेतु नजदीकी BSK, नगर निगम या प्रखंड कार्यालय जाएं।",
        },
        {
          stepNumber: 4,
          title: "अपना पावती नंबर सहेजें",
          detail:
            "सरकारी पोर्टल या सुविधा केंद्र पर जमा करने के बाद अपनी आवेदन संदर्भ संख्या नोट करें और उसे GovtConnect में ट्रैक करें।",
        },
      ]
    : bn
    ? [
        {
          stepNumber: 1,
          title: "অনুমান ছাড়া সঠিক যোগ্যতা যাচাই করুন",
          detail: `আবেদন জমা দেওয়ার আগে ${locScheme.name} (${dispState})-এর সরকারি নিয়ম অনুযায়ী আয়, বয়স ও শ্রেণির শর্তাবলি নিশ্চিত করুন।`,
        },
        {
          stepNumber: 2,
          title: "প্রয়োজনীয় শংসাপত্র আগে থেকেই গুছিয়ে নিন",
          detail: mandatoryDocs
            ? `${mandatoryDocs}-এর স্পষ্ট প্রতিলিপি প্রস্তুত রাখুন। কোনো তৃতীয় পক্ষের ওয়েবসাইটে ব্যাঙ্ক পিন বা ওটিপি শেয়ার করবেন না।`
            : "প্রয়োজনীয় নথির তালিকা পর্যালোচনা করুন এবং কোনো শংসাপত্র নবীকরণ প্রয়োজন কিনা যাচাই করুন।",
        },
        {
          stepNumber: 3,
          title: "অনলাইন পোর্টাল অথবা সহায়তা ডেস্ক বেছে নিন",
          detail: scheme.official_url
            ? `সরাসরি ${locScheme.official_source} (${scheme.official_url})-এর মাধ্যমে আবেদন করুন, অথবা তালিকাভুক্ত BSK / CSC কেন্দ্রে বিনামূল্যে বা নির্ধারিত ফি-তে সহায়তা নিন।`
            : "যেহেতু কোনো যাচাইকৃত অনলাইন পোর্টাল লিংক যুক্ত নেই, সরকারিভাবে আবেদনের জন্য নিকটবর্তী BSK, পৌরসভা বা ব্লক অফিসে যান।",
        },
        {
          stepNumber: 4,
          title: "আপনার স্বীকৃতি (Acknowledgement) নম্বর সংরক্ষণ করুন",
          detail:
            "সরকারি পোর্টাল বা সহায়তা কেন্দ্রে আবেদন জমা দেওয়ার পর প্রাপ্ত রেফারেন্স নম্বরটি লিখে রাখুন এবং GovtConnect-এ ট্র্যাক করুন।",
        },
      ]
    : [
        {
          stepNumber: 1,
          title: "Check Eligibility Without Guesswork",
          detail: `Review official rules for ${scheme.name} (${scheme.state_coverage}) and confirm income, age, and category norms before submitting.`,
        },
        {
          stepNumber: 2,
          title: "Gather Certificates in Advance",
          detail: mandatoryDocs
            ? `Keep clear copies of ${mandatoryDocs} ready. Do not share bank PINs or OTPs on third-party websites.`
            : "Review the required documents list and check if any certificate needs renewal.",
        },
        {
          stepNumber: 3,
          title: "Choose Online Portal or Assisted Desk",
          detail: scheme.official_url
            ? `Apply directly via ${scheme.official_source} (${scheme.official_url}), or request free/regulated operator help at a listed BSK / CSC centre.`
            : "Because no verified online portal is linked, visit your nearest BSK, Municipal, or Block Office for official submission.",
        },
        {
          stepNumber: 4,
          title: "Save Your Acknowledgement Number",
          detail:
            "After submission on the government portal or facilitation centre, write down your application reference number and track it in GovtConnect.",
        },
      ];

  const centerNote = hi
    ? scheme.state_coverage === "All India"
      ? "नागरिक नजदीकी कॉमन सर्विस सेंटर (CSC), जिला कार्यालय या पश्चिम बंगाल में बांग्ला सहायता केंद्र (BSK) पर निःशुल्क या निर्धारित शुल्क सहायता ले सकते हैं।"
      : `नीचे दिए गए सहायता केंद्र ${dispState} में दस्तावेज स्कैनिंग और आधिकारिक पोर्टल नेविगेशन में नागरिकों की मदद कर सकते हैं।`
    : bn
    ? scheme.state_coverage === "All India"
      ? "নাগরিকরা অনুমোদিত কমন সার্ভিস সেন্টার (CSC), জেলা দপ্তর অথবা পশ্চিমবঙ্গে বাংলা সহায়তা কেন্দ্রে (BSK) সশরীরে ফর্ম পূরণে সহায়তা নিতে পারেন।"
      : `নিচে তালিকাভুক্ত সহায়তা কেন্দ্রগুলি ${dispState}-এ নথি স্ক্যানিং এবং সরকারি পোর্টাল ব্যবহারে নাগরিকদের সাহায্য করতে পারে।`
    : scheme.state_coverage === "All India"
    ? "Citizens can seek in-person form assistance at authorized Common Service Centres (CSCs), District offices, or Bangla Sahayata Kendras (BSKs) in West Bengal."
    : `Listed facilitation centres below can assist citizens in ${scheme.state_coverage} with document scanning and official portal navigation.`;

  return {
    simpleSteps,
    recommendedCenters,
    centerNote,
    checklistHref: `/documents?scheme=${encodeURIComponent(scheme.scheme_id)}`,
  };
}

/**
 * Generates profile-relevant reminder suggestions without inventing fake deadlines.
 */
export function buildSuggestedReminders(
  profile: UserProfile,
  evaluations: EligibilityResult[],
  existingReminders: ReminderItem[],
  savedSchemeIds: string[],
  language: SupportedLanguage = "en"
): SuggestedReminder[] {
  const hi = language === "hi";
  const bn = language === "bn";
  const existingKeys = new Set(
    existingReminders.map((r) => `${r.scheme_id || ""}|${r.title.toLowerCase()}`)
  );

  const suggestions: SuggestedReminder[] = [];
  const nextMonth = new Date(Date.now() + 30 * 86400_000)
    .toISOString()
    .slice(0, 10);
  const twoWeeks = new Date(Date.now() + 14 * 86400_000)
    .toISOString()
    .slice(0, 10);

  const priorityItems = evaluations
    .filter((e) => e.status === "eligible" || e.status === "potential")
    .sort((a, b) => {
      const aSaved = savedSchemeIds.includes(a.scheme.scheme_id) ? 1 : 0;
      const bSaved = savedSchemeIds.includes(b.scheme.scheme_id) ? 1 : 0;
      return bSaved - aSaved || b.score - a.score;
    })
    .slice(0, 5);

  for (const item of priorityItems) {
    const s = localizeScheme(item.scheme, language);
    const title = hi
      ? `${s.name} — पोर्टल तिथि व दस्तावेज जांचें`
      : bn
      ? `${s.name} — পোর্টালের সময়সীমা ও নথি যাচাই করুন`
      : `Verify ${s.name} Portal Window & Documents`;
    const key = `${s.scheme_id}|${title.toLowerCase()}`;
    if (existingKeys.has(key)) continue;

    suggestions.push({
      key,
      scheme_id: s.scheme_id,
      scheme_name: s.name,
      title,
      message: hi
        ? `${s.official_source} (${s.deadline}) पर वर्तमान चक्र जांचें और ${
            s.required_documents[0]?.name || "आवश्यक प्रमाण पत्र"
          } तैयार रखें।`
        : bn
        ? `${s.official_source} (${s.deadline})-এ বর্তমান চক্র যাচাই করুন এবং ${
            s.required_documents[0]?.name || "প্রয়োজনীয় শংসাপত্র"
          } প্রস্তুত রাখুন।`
        : `Check current cycle status on ${s.official_source} (${s.deadline}) and confirm ${
            s.required_documents[0]?.name || "required certificates"
          }.`,
      due_date: twoWeeks,
      reason: savedSchemeIds.includes(s.scheme_id)
        ? hi
          ? "आपकी सहेजी गई योजना से जुड़ा"
          : bn
          ? "আপনার সংরক্ষিত প্রকল্পের সাথে যুক্ত"
          : "Linked to your saved scheme"
        : hi
        ? `आपकी प्रोफ़ाइल से मेल खाता है (${item.score}%)`
        : bn
        ? `আপনার প্রোফাইলের সাথে সামঞ্জস্যপূর্ণ (${item.score}%)`
        : `Matches your profile (${item.score}%)`,
    });
  }

  if (profile.is_student) {
    const title = hi
      ? "वार्षिक छात्रवृत्ति और बोनाफाइड नवीनीकरण जांच"
      : bn
      ? "বার্ষিক বৃত্তি ও বোনাফাইড নবীকরণ যাচাই"
      : "Annual Scholarship & Bonafide Renewal Check";
    const key = `|${title.toLowerCase()}`;
    if (!existingKeys.has(key)) {
      suggestions.push({
        key,
        scheme_id: null,
        scheme_name: null,
        title,
        message: hi
          ? "शैक्षणिक पोर्टल की अंतिम तिथियों से पहले अद्यतन अंकतालिका, संस्थान बोनाफाइड पत्र और आय प्रमाण पत्र तैयार रखें।"
          : bn
          ? "শিক্ষাবৃত্তি পোর্টালের শেষ তারিখের আগে হালনাগাদ মার্কশিট, প্রতিষ্ঠানের বোনাফাইড পত্র ও আয়ের শংসাপত্র প্রস্তুত রাখুন।"
          : "Ensure updated marksheets, institutional bonafide letter, and family income certificate are ready before academic portal deadlines.",
        due_date: nextMonth,
        reason: hi
          ? "छात्र प्रोफ़ाइल सक्रिय"
          : bn
          ? "শিক্ষার্থী প্রোফাইল সক্রিয়"
          : "Student profile active",
      });
    }
  }

  if (profile.is_farmer) {
    const title = hi
      ? "मौसमी किसान किस्त और भूमि अभिलेख जांच"
      : bn
      ? "মরসুমি কৃষক কিস্তি ও জমির রেকর্ড যাচাই"
      : "Seasonal Farmer Installment & Land Record Check";
    const key = `|${title.toLowerCase()}`;
    if (!existingKeys.has(key)) {
      suggestions.push({
        key,
        scheme_id: null,
        scheme_name: null,
        title,
        message: hi
          ? "आधिकारिक कृषि पोर्टल पर बैंक सीडिंग और नवीनतम भूमि अभिलेख / कृषक बंधु / पीएम-किसान किस्त स्थिति जांचें।"
          : bn
          ? "সরকারি কৃষি পোর্টালে ব্যাঙ্ক সিডিং এবং সর্বশেষ জমির পরচা / কৃষক বন্ধু / PM-KISAN কিস্তির অবস্থা যাচাই করুন।"
          : "Confirm bank seeding and latest RoR / Krishak Bandhu / PM-KISAN installment status on the official agriculture portal.",
        due_date: nextMonth,
        reason: hi
          ? "किसान प्रोफ़ाइल सक्रिय"
          : bn
          ? "কৃষক প্রোফাইল সক্রিয়"
          : "Farmer profile active",
      });
    }
  }

  if (profile.age !== null && profile.age >= 60) {
    const title = hi
      ? "वार्षिक वरिष्ठ पेंशन और जीवन प्रमाण पत्र जांच"
      : bn
      ? "বার্ষিক প্রবীণ পেনশন ও জীবন শংসাপত্র যাচাই"
      : "Annual Senior Pension & Life Certificate Check";
    const key = `|${title.toLowerCase()}`;
    if (!existingKeys.has(key)) {
      suggestions.push({
        key,
        scheme_id: null,
        scheme_name: null,
        title,
        message: hi
          ? "नगर निगम कार्यालय, बैंक या BSK पर वार्षिक पेंशन निरंतरता / जीवन प्रमाण स्थिति सत्यापित करें।"
          : bn
          ? "পৌরসভা দপ্তর, ব্যাঙ্ক বা BSK-তে বার্ষিক পেনশনের ধারাবাহিকতা ও জীবন প্রমাণ শংসাপত্র যাচাই করুন।"
          : "Verify annual pension continuation / Jeevan Pramaan status at your municipal office, bank, or BSK.",
        due_date: nextMonth,
        reason: hi
          ? "वरिष्ठ नागरिक मार्गदर्शन"
          : bn
          ? "প্রবীণ নাগরিক নির্দেশিকা"
          : "Senior citizen guidance",
      });
    }
  }

  return suggestions.slice(0, 4);
}
