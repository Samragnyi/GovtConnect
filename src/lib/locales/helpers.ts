import type { SupportedLanguage } from "@/lib/i18n";
import type {
  DiscoveryCategory,
  Scheme,
  SchemeApplicationStatus,
  ServiceCenter,
} from "@/lib/types";
import type {
  FacilityCategory,
  PublicFacilityItem,
  StateExplorerMeta,
} from "@/lib/constants/location-explorer";
import type { PublicServiceItem, ServiceCategoryMeta } from "@/lib/constants/public-services";
import type { SchemeSupplementalDetails } from "@/lib/scheme-details";
import type {
  ApplicationWalkthroughStep,
  DocumentDetailedExplanation,
  SchemeDocumentAssistantData,
} from "@/lib/document-assistant";
import {
  BENEFIT_FREQUENCY_TYPE_HI,
  BENEFIT_TYPES_HI,
  CATEGORY_AUDIENCE_HI,
  CATEGORY_DESC_HI,
  CATEGORY_SHORT_HI,
  CATEGORY_TITLE_HI,
  CURATED_DOC_ASSISTANT_HI,
  DOC_CATEGORY_LABEL_HI,
  EDUCATION_OPTIONS_HI,
  EMPLOYMENT_STATUS_HI,
  GENDER_HI,
  GOVERNMENT_LEVEL_HI,
  INCOME_CATEGORY_HI,
  INCOME_RANGE_HI,
  LIFECYCLE_STATUS_HI,
  MARITAL_STATUS_HI,
  OCCUPATION_OPTIONS_HI,
  SOCIAL_CATEGORY_HI,
  SUPPLEMENTAL_HI,
  TARGET_BENEFICIARY_FILTERS_HI,
  VERIFICATION_STATUS_HI,
  patchSchemeForLanguage,
} from "@/lib/locales/catalog-schemes-hi";
import {
  DISCOVERY_CATEGORIES_HI,
  PUBLIC_SERVICES_HI,
  SERVICE_CATEGORIES_HI,
} from "@/lib/locales/catalog-services-hi";
import {
  ADDITIONAL_FACILITIES_HI,
  DISTRICT_NAMES_HI,
  FACILITY_TYPE_LABELS_HI,
  PILOT_STATUS_HI,
  REGION_NAMES_HI,
  SERVICE_CENTERS_HI,
  STATE_NAMES_HI,
  STATE_OVERVIEW_HI,
  STATE_TYPE_HI,
  localizePortalLabelHi,
  localizeStateOverviewHi,
} from "@/lib/locales/places-hi";
import {
  DISTRICT_NAMES_BN,
  FACILITY_TYPE_LABELS_BN,
  OPTION_MAPS_BN,
  PILOT_STATUS_BN,
  REGION_NAMES_BN,
  STATE_NAMES_BN,
  STATE_OVERVIEW_CAPITAL_BN,
  STATE_TYPE_BN,
} from "@/lib/locales/shared-bn";
import { patchSchemeForBengali } from "@/lib/locales/catalog-schemes-bn";
import { DISCOVERY_CATEGORIES_BN } from "@/lib/locales/catalog-categories-bn";
import { SUPPLEMENTAL_BN } from "@/lib/locales/supplemental-bn";
import { SCHEME_CATEGORIES } from "@/lib/constants/categories";

const CATEGORY_BY_KEY = new Map<string, (typeof SCHEME_CATEGORIES)[number]>();
for (const c of SCHEME_CATEGORIES) {
  CATEGORY_BY_KEY.set(c.slug, c);
  CATEGORY_BY_KEY.set(c.shortTitle, c);
  CATEGORY_BY_KEY.set(c.title, c);
}

export function localizeScheme(scheme: Scheme, lang: SupportedLanguage): Scheme {
  if (lang === "hi") return patchSchemeForLanguage(scheme);
  if (lang === "bn") return patchSchemeForBengali(scheme);
  return scheme;
}


export function localizeSchemeSupplemental(
  scheme: Scheme,
  base: SchemeSupplementalDetails,
  lang: SupportedLanguage
): SchemeSupplementalDetails {
  if (lang === "hi") {
    const exact = SUPPLEMENTAL_HI[scheme.scheme_id];
    if (exact) return exact;
    const isUnverified = scheme.verification_status === "unverified";
    return {
      benefitFrequency: {
        type: base.benefitFrequency.type,
        summary: isUnverified
          ? "लाभ चक्र और वितरण कार्यक्रम असत्यापित हैं; कृपया सीधे संबंधित विभाग से पुष्टि करें।"
          : "सटीक वितरण समय-सारणी और नवीनीकरण नियमों के लिए आधिकारिक योजना परिपत्र देखें。",
      },
      importantLimitations:
        scheme.other_eligibility.length > 0
          ? localizeScheme(scheme, lang).other_eligibility
          : ["आधिकारिक पोर्टल पर वर्तमान विभागीय अपवर्जन और आय/दस्तावेज मानदंड सत्यापित करें।"],
      renewalDeadline:
        "असत्यापित — नवीन व नवीनीकरण तिथियों की पुष्टि सीधे संबंधित विभाग से करें。",
      commonRejectionReasons: [],
      govtConnectOverview:
        "आधिकारिक सरकारी पोर्टल खोलने से पहले पात्रता शर्तों और आवश्यक दस्तावेजों की समीक्षा करने में नागरिकों की सहायता के लिए यह सारांश GovtConnect द्वारा तैयार किया गया है。",
      faqs: [
        {
          question: "वर्तमान अंतिम तिथियां और सटीक लाभ राशि कहां से सत्यापित करें?",
          answer:
            "अंतिम तिथियों, स्लैब और परिपत्रों की पुष्टि हमेशा इस पृष्ठ पर दिए गए आधिकारिक विभाग स्रोत से ही करें。",
        },
      ],
    };
  }
  if (lang === "bn") {
    const exact = SUPPLEMENTAL_BN[scheme.scheme_id];
    if (exact) return exact;
    const isUnverified = scheme.verification_status === "unverified";
    return {
      benefitFrequency: {
        type: base.benefitFrequency.type,
        summary: isUnverified
          ? "সুবিধার চক্র এবং বিতরণের সময়সূচি এখনো যাচাই করা হয়নি; দয়া করে সরাসরি সংশ্লিষ্ট দপ্তরে নিশ্চিত করুন।"
          : "সঠিক বিতরণের সময়সূচি এবং নবীকরণের নিয়মের জন্য অফিশিয়াল প্রকল্পের বিজ্ঞপ্তি দেখুন।",
      },
      importantLimitations:
        scheme.other_eligibility.length > 0
          ? localizeScheme(scheme, lang).other_eligibility
          : ["অফিশিয়াল পোর্টালে বর্তমান বিভাগীয় বর্জন এবং আয়/নথিপত্র শর্তাবলি যাচাই করুন।"],
      renewalDeadline:
        "যাচাইকরণ অপেক্ষমাণ — নবীকরণ ও আবেদনের তারিখ সরাসরি সংশ্লিষ্ট দপ্তর থেকে নিশ্চিত করুন।",
      commonRejectionReasons: [],
      govtConnectOverview:
        "অফিশিয়াল সরকারি পোর্টাল খোলার পূর্বে যোগ্যতা ও প্রয়োজনীয় নথিপত্র পর্যালোচনা করতে নাগরিকদের সহায়তা করার জন্য এই সারসংক্ষেপ GovtConnect দ্বারা তৈরি করা হয়েছে।",
      faqs: [
        {
          question: "বর্তমান শেষ তারিখ এবং সঠিক সুবিধার পরিমাণ কোথায় যাচাই করবেন?",
          answer:
            "শেষ তারিখ, স্ল্যাব এবং নির্দেশিকার সত্যতা সর্বদা এই পৃষ্ঠায় প্রদত্ত সরকারি দপ্তরের উৎস থেকে নিশ্চিত করুন।",
        },
      ],
    };
  }
  return base;
}

export function localizeDocumentAssistantData(
  scheme: Scheme,
  base: SchemeDocumentAssistantData,
  lang: SupportedLanguage
): SchemeDocumentAssistantData {
  if (lang !== "hi") return base;
  const locScheme = localizeScheme(scheme, lang);
  const curated = CURATED_DOC_ASSISTANT_HI[scheme.scheme_id];
  if (curated) {
    return {
      schemeId: base.schemeId,
      documents: curated.documents,
      walkthroughSteps: curated.walkthroughSteps,
      trackingMechanism: {
        ...base.trackingMechanism,
        portalName: curated.trackingPortalName,
        referenceIdentifierName: curated.trackingReferenceName,
        instructions: curated.trackingInstructions,
      },
    };
  }

  const docs: DocumentDetailedExplanation[] = base.documents.map((d, idx) => {
    const reqDoc = locScheme.required_documents[idx];
    const docName = reqDoc?.name || d.name;
    const authority = reqDoc?.issuingAuthority || d.issuingAuthority;
    let whyRequired = `${locScheme.name} की पात्रता शर्तें प्रमाणित करने हेतु ${locScheme.department} द्वारा आवश्यक।`;
    let whereToObtain = `${authority} से संपर्क करें या नजदीकी नागरिक सुविधा केंद्र (BSK/CSC) पर जाएं।`;
    let needsRenewal = "आधिकारिक योजना दिशानिर्देश देखें; आय जैसे प्रमाण पत्र सामान्यतः 1 वर्ष के लिए वैध होते हैं।";
    let alternatives = "स्वीकृत विकल्पों या राजपत्रित सत्यापन के लिए आधिकारिक परिपत्र देखें।";

    switch (d.categoryType) {
      case "identity":
        whyRequired = "कानूनी पहचान, सही नाम वर्तनी और आयु पात्रता सिद्ध करने के लिए आवश्यक।";
        whereToObtain = "आधार सेवा केंद्र, निर्वाचन आयोग (voters.eci.gov.in), या जन्म पंजीयक।";
        needsRenewal = "नवीनीकरण आवश्यक नहीं; पता या बायोमेट्रिक पुराना होने पर अपडेट कराएं।";
        alternatives = "पासपोर्ट, वोटर आईडी (EPIC), ड्राइविंग लाइसेंस या जन्म प्रमाण पत्र।";
        break;
      case "address":
        whyRequired = `${localizeStateName(scheme.state_coverage, lang)} में निवास सिद्ध करने हेतु।`;
        whereToObtain = "राज्य ई-डिस्ट्रिक्ट पोर्टल, SDO कार्यालय या खाद्य एवं आपूर्ति विभाग।";
        needsRenewal = "जब तक आप पता या राज्य न बदलें, जीवन भर मान्य रहता है।";
        alternatives = "डिजिटल राशन कार्ड, बिजली बिल, बैंक पासबुक या SDO निवास प्रमाण पत्र।";
        break;
      case "income":
        whyRequired = `पुष्टि करता है कि पारिवारिक आय सीमा (${locScheme.income_requirement_text}) के अनुरूप है।`;
        whereToObtain = "प्रखंड विकास अधिकारी (BDO), SDO या नगर कार्यकारी अधिकारी।";
        needsRenewal = "हां। आय प्रमाण पत्र सामान्यतः 6 से 12 माह (चालू वित्तीय वर्ष) तक मान्य रहते हैं।";
        alternatives = "ITR पावती, फॉर्म-16 (वेतनभोगी परिवारों हेतु), या लागू BPL/अंत्योदय राशन कार्ड।";
        break;
      case "caste":
        whyRequired = "आरक्षित श्रेणी लाभ या कोटा पात्रता प्रमाणित करने हेतु।";
        whereToObtain = "उप-मंडल अधिकारी (SDO) / पिछड़ा वर्ग कल्याण विभाग।";
        needsRenewal = "SC और ST प्रमाण पत्र जीवन भर मान्य; OBC-NCL को सामान्यतः वार्षिक नवीनीकरण चाहिए।";
        alternatives = "राज्य पिछड़ा वर्ग पोर्टल से डिजिटल सत्यापित जाति प्रमाण पत्र।";
        break;
      case "disability":
        whyRequired = "अधिकृत मेडिकल बोर्ड द्वारा मूल्यांकित 40%+ बेंचमार्क दिव्यांगता प्रमाणित करने हेतु।";
        whereToObtain = "जिला अस्पताल मेडिकल बोर्ड या स्वावलंबन पोर्टल (swavlambancard.gov.in)।";
        needsRenewal = "स्थायी कार्ड समाप्त नहीं होते; अस्थायी प्रमाण पत्रों का समय-समय पर पुनर्मूल्यांकन होता है।";
        alternatives = "डिजिटल UDID कार्ड / स्वावलंबन ई-प्रमाण पत्र।";
        break;
      case "education":
        whyRequired = "शैक्षणिक योग्यता, पिछली परीक्षा के अंक या नियमित नामांकन प्रमाणित करने हेतु।";
        whereToObtain = "स्कूल, कॉलेज, विश्वविद्यालय या डिजिलॉकर (DigiLocker)।";
        needsRenewal = "प्रत्येक नए शैक्षणिक सत्र में नवीनतम अंकतालिका / प्रवेश रसीद आवश्यक।";
        alternatives = "डिजिलॉकर सत्यापित डिजिटल अंकतालिका या संस्थान प्रमुख का बोनाफाइड प्रमाण पत्र।";
        break;
      case "bank":
        whyRequired = "सीधे लाभार्थी के बैंक खाते में DBT द्वारा धनराशि भेजने हेतु।";
        whereToObtain = "संबंधित बैंक शाखा जहां आपका एकल खाता संचालित है।";
        needsRenewal = "नवीनीकरण नहीं; खाता सक्रिय और आधार NPCI से जुड़ा रहना चाहिए।";
        alternatives = "नाम व IFSC वाला रद्द चेक या बैंक प्रबंधक की मुहर वाला आधिकारिक स्टेटमेंट।";
        break;
      case "photo":
        whyRequired = "आवेदन पत्र पर लगाने और पोर्टल पर पहचान सत्यापन हेतु।";
        whereToObtain = "स्वयं का हालिया पासपोर्ट आकार का रंगीन फोटो।";
        needsRenewal = "पिछले 3 से 6 महीनों के भीतर खींचा गया।";
        alternatives = "JPG/PNG प्रारूप में स्पष्ट डिजिटल स्कैन।";
        break;
    }

    return {
      ...d,
      name: docName,
      categoryLabel: DOC_CATEGORY_LABEL_HI[d.categoryType] || d.categoryLabel,
      issuingAuthority: authority,
      whyRequired,
      whereToObtain,
      needsRenewal,
      alternatives,
      officialFormatNotes:
        reqDoc?.notes || "साफ, पठनीय और जहां आवश्यक हो वहां स्व-सत्यापित प्रति रखें।",
    };
  });

  const isOnline = Boolean(scheme.official_url);
  const steps: ApplicationWalkthroughStep[] = [
    {
      stepNumber: 1,
      title: "पात्रता की जांच करें",
      shortTitle: "1. पात्रता जांचें",
      description: `पुष्टि करें कि आप ${locScheme.name} के लिए आयु, आय (${locScheme.income_requirement_text}), राज्य निवास (${localizeStateName(scheme.state_coverage, lang)}) और श्रेणी नियम पूरे करते हैं।`,
      actionLabel: `${locScheme.name} पात्रता जांचें`,
      actionHref: `/eligibility?scheme=${encodeURIComponent(scheme.scheme_id)}`,
      checkpointGuidance: `लक्षित लाभार्थी जांचें: ${locScheme.target_beneficiaries.join(", ")}।`,
      commonPitfall: "आय या आयु सीमा सत्यापित किए बिना आवेदन तैयारी शुरू करना।",
    },
    {
      stepNumber: 2,
      title: "आवश्यक दस्तावेज तैयार करें",
      shortTitle: "2. दस्तावेज तैयारी",
      description: `${locScheme.department} द्वारा मांगे गए सभी अनिवार्य प्रमाण पत्र (पहचान, पता, आय, बैंक विवरण व योजना-विशिष्ट प्रमाण) एकत्र व सत्यापित करें।`,
      checkpointGuidance: "सुनिश्चित करें कि पहचान पत्र, पते व बैंक पासबुक में नाम और जन्मतिथि समान हों।",
      commonPitfall: "समाप्त आय प्रमाण पत्र या संयुक्त बैंक खाता जमा करना जिससे DBT विफल हो जाए।",
    },
    {
      stepNumber: 3,
      title: isOnline
        ? "आधिकारिक आवेदन पोर्टल पर जाएं"
        : "अधिकृत सुविधा केंद्र / कार्यालय जाएं",
      shortTitle: isOnline ? "3. पोर्टल खोलें" : "3. कार्यालय जाएं",
      description: isOnline
        ? `सक्रिय आवेदन प्रपत्र खोलने के लिए ${locScheme.name} के सत्यापित सरकारी पोर्टल (${locScheme.official_source}) पर जाएं।`
        : "आधिकारिक आवेदन पत्र प्राप्त करने के लिए नजदीकी BDO कार्यालय, नगर निगम या बांग्ला सहायता केंद्र (BSK) पर जाएं।",
      actionLabel: isOnline
        ? "आधिकारिक आवेदन पोर्टल खोलें"
        : "नजदीकी सेवा केंद्र खोजें",
      actionHref: scheme.official_url || "/services",
      actionIsExternal: isOnline,
      checkpointGuidance: isOnline
        ? "कोई भी विवरण भरने से पहले सुनिश्चित करें कि वेबसाइट .gov.in या .nic.in पर समाप्त होती है।"
        : "आधिकारिक प्रपत्र निःशुल्क लें; किसी भी दलाल को अवैध शुल्क न दें।",
      commonPitfall: isOnline
        ? "असत्यापित निजी ब्लॉग या विज्ञापन वाली वेबसाइटों पर व्यक्तिगत विवरण भरना।"
        : "सरकारी कार्यालय समय (सामान्यतः कार्यदिवस सुबह 10:30 – शाम 4:00) के बाहर जाना।",
    },
    {
      stepNumber: 4,
      title: "आवेदन प्रपत्र सावधानीपूर्वक भरें",
      shortTitle: "4. फॉर्म भरें",
      description: "आधिकारिक दिशानिर्देशों के अनुसार आवेदक विवरण, पारिवारिक पृष्ठभूमि, श्रेणी और आधार-लिंक बैंक खाता विवरण सटीक भरें।",
      checkpointGuidance: "प्रत्येक प्रविष्टि का अपने मूल प्रमाण पत्रों से मिलान करें।",
      commonPitfall: "आवेदक नाम और बैंक खाता धारक नाम की वर्तनी में अंतर होना।",
    },
    {
      stepNumber: 5,
      title: "आवश्यक दस्तावेज व जानकारी जमा करें",
      shortTitle: "5. जमा करें",
      description: isOnline
        ? "आधिकारिक पोर्टल पर सहायक दस्तावेजों की स्पष्ट स्कैन की गई प्रतियां अपलोड करें और अंतिम सबमिट (Lock) करें।"
        : "निर्धारित सरकारी काउंटर पर भरे हुए फॉर्म के साथ स्व-सत्यापित दस्तावेज प्रतियां जमा करें।",
      checkpointGuidance: "हमेशा पुष्टि करें कि आवेदन अंतिम रूप से सबमिट हो गया है और ड्राफ्ट में नहीं बचा।",
      commonPitfall: "धुंधले या कटे हुए दस्तावेज स्कैन अपलोड करना।",
    },
    {
      stepNumber: 6,
      title: "आवेदन संदर्भ संख्या व पावती सहेजें",
      shortTitle: "6. संदर्भ सहेजें",
      description: "अपना आधिकारिक आवेदन आईडी (Application ID), पावती रसीद संख्या या चालान संदर्भ सुरक्षित नोट करें।",
      checkpointGuidance: "संदर्भ संख्या को अपने GovtConnect डैशबोर्ड या फोन नोट्स में सुरक्षित रखें।",
      commonPitfall: "पावती रसीद लिए बिना काउंटर या ब्राउज़र बंद कर देना।",
    },
    {
      stepNumber: 7,
      title: "आधिकारिक समर्थन होने पर स्थिति ट्रैक करें",
      shortTitle: "7. स्थिति जांचें",
      description: isOnline
        ? "आधिकारिक पोर्टल पर अपनी आवेदन संदर्भ संख्या डालकर क्षेत्रीय सत्यापन, स्वीकृति व DBT भुगतान की स्थिति देखें।"
        : "अपनी पावती रसीद के साथ स्थानीय BDO / नगर पालिका कार्यालय या BSK डेस्क पर आवेदन स्थिति पूछें।",
      actionLabel: isOnline ? "आधिकारिक पोर्टल पर ट्रैक करें" : undefined,
      actionHref: scheme.official_url || undefined,
      actionIsExternal: isOnline,
      checkpointGuidance: "यदि मोबाइल पर दस्तावेज सुधार (Defect/Resubmission) संदेश आए तो तुरंत कार्रवाई करें।",
      commonPitfall: "वार्षिक अंतिम तिथि से पहले आवेदन स्थिति न जांचना।",
    },
  ];

  return {
    schemeId: base.schemeId,
    documents: docs,
    walkthroughSteps: steps,
    trackingMechanism: {
      ...base.trackingMechanism,
      portalName: isOnline ? locScheme.official_source : "स्थानीय प्रशासनिक कार्यालय / BSK",
      referenceIdentifierName: "आवेदन पावती / फॉर्म संदर्भ संख्या",
      instructions: isOnline
        ? `पावती संख्या की मदद से अपनी आवेदन स्थिति जांचने के लिए ${scheme.official_url} पर जाएं।`
        : "अपनी हस्ताक्षरित पावती रसीद के साथ नजदीकी सरकारी कार्यालय या BSK केंद्र पर संपर्क करें।",
    },
  };
}

export function localizeDiscoveryCategory(
  cat: DiscoveryCategory,
  lang: SupportedLanguage
): DiscoveryCategory {
  const patch =
    lang === "hi"
      ? DISCOVERY_CATEGORIES_HI[cat.slug] ||
        (cat.legacy_slug ? DISCOVERY_CATEGORIES_HI[cat.legacy_slug] : undefined)
      : lang === "bn"
      ? DISCOVERY_CATEGORIES_BN[cat.slug] ||
        (cat.legacy_slug ? DISCOVERY_CATEGORIES_BN[cat.legacy_slug] : undefined)
      : undefined;

  if (!patch) return cat;
  return {
    ...cat,
    title: patch.title,
    short_title: patch.short_title,
    description: patch.description,
    intro: patch.intro,
    overview: patch.overview,
    audience: patch.audience,
    available_benefits: patch.available_benefits,
    eligibility_conditions: patch.eligibility_conditions,
    financial_assistance_summary: patch.financial_assistance_summary,
    essential_documents: patch.essential_documents,
    faqs: patch.faqs,
    subcategories: cat.subcategories.map((sub) => {
      const subPatch = patch.subcategories[sub.slug];
      return subPatch
        ? { ...sub, title: subPatch.title, description: subPatch.description }
        : sub;
    }),
  };
}

export function localizeServiceCategory(
  cat: ServiceCategoryMeta,
  lang: SupportedLanguage
): ServiceCategoryMeta {
  if (lang !== "hi") return cat;
  const patch = SERVICE_CATEGORIES_HI[cat.slug];
  return patch ? { ...cat, ...patch } : cat;
}

export function localizePublicService(
  svc: PublicServiceItem,
  lang: SupportedLanguage
): PublicServiceItem {
  if (lang !== "hi") return svc;
  const patch = PUBLIC_SERVICES_HI[svc.id];
  return patch ? { ...svc, ...patch } : svc;
}

export function localizeStateName(state: string, lang: SupportedLanguage): string {
  if (lang === "hi") return STATE_NAMES_HI[state] || state;
  if (lang === "bn") return STATE_NAMES_BN[state] || state;
  return state;
}

export function localizeDistrictName(district: string, lang: SupportedLanguage): string {
  if (lang === "hi") return DISTRICT_NAMES_HI[district] || district;
  if (lang === "bn") return DISTRICT_NAMES_BN[district] || district;
  return district;
}

export function localizeStateProfile(
  meta: StateExplorerMeta,
  lang: SupportedLanguage
): StateExplorerMeta {
  if (lang === "bn") {
    const bnName = STATE_NAMES_BN[meta.name] || meta.name;
    const bnType = STATE_TYPE_BN[meta.type] || meta.type;
    const bnRegion = REGION_NAMES_BN[meta.region] || meta.region;
    const bnPilot = PILOT_STATUS_BN[meta.pilotStatus] || meta.pilotStatus;
    const bnCapital = STATE_OVERVIEW_CAPITAL_BN[meta.slug] || meta.capital;
    return {
      ...meta,
      name: bnName,
      type: bnType as StateExplorerMeta["type"],
      region: bnRegion as StateExplorerMeta["region"],
      capital: bnCapital,
      pilotStatus: bnPilot as StateExplorerMeta["pilotStatus"],
      officialPortalLabel: `${bnName} সরকারি পোর্টাল`,
      overview:
        meta.slug === "west-bengal"
          ? "পশ্চিমবঙ্গের ২৩টি জেলা, বাংলা সহায়তা কেন্দ্র (BSK) এবং রাজ্য-নির্দিষ্ট সামাজিক সুরক্ষা, শিক্ষা ও স্বাস্থ্য প্রকল্পের পূর্ণাঙ্গ তালিকা।"
          : `${bnName}-এ প্রযোজ্য সর্বভারতীয় কেন্দ্রীয় প্রকল্প এবং রাজ্য স্তরের প্রধান সরকারি পোর্টাল ও সহায়তাকেন্দ্র দেখুন।`,
    };
  }
  if (lang !== "hi") return meta;
  const hiMeta = STATE_OVERVIEW_HI[meta.slug];
  return {
    ...meta,
    name: STATE_NAMES_HI[meta.name] || meta.name,
    type: (STATE_TYPE_HI[meta.type] as StateExplorerMeta["type"]) || meta.type,
    region: (REGION_NAMES_HI[meta.region] as StateExplorerMeta["region"]) || meta.region,
    capital: hiMeta?.capital || meta.capital,
    pilotStatus: (PILOT_STATUS_HI[meta.pilotStatus] as StateExplorerMeta["pilotStatus"]) || meta.pilotStatus,
    officialPortalLabel: localizePortalLabelHi(meta),
    overview: localizeStateOverviewHi(meta),
  };
}

const SEEDED_SERVICE_CENTER_LOC: Record<
  string,
  Record<
    "hi" | "bn",
    Partial<Pick<ServiceCenter, "name" | "service_type" | "address" | "timings" | "helpline">>
  >
> = {
  "Bangla Sahayata Kendra (BSK) — Kolkata Collectorate Hub": {
    hi: {
      name: "बांग्ला सहायता केंद्र (BSK) — कोलकाता समाहरणालय केंद्र",
      service_type: "नागरिक सेवा एवं योजना सहायता केंद्र (BSK)",
      address: "कोलकाता जिला समाहरणालय भवन, 11 एन.एस. रोड, डलहौजी, कोलकाता - 700001",
      timings: "सोमवार–शुक्रवार, सुबह 10:00 बजे – शाम 5:30 बजे (स्थानीय अवकाश सूची जांचें)",
      helpline: "उपलब्ध नहीं — BSK पोर्टल देखें",
    },
    bn: {
      name: "বাংলা সহায়তা কেন্দ্র (BSK) — কলকাতা কালেক্টরেট হাব",
      service_type: "নাগরিক পরিষেবা ও প্রকল্প সহায়তা কেন্দ্র (BSK)",
      address: "কলকাতা জেলা কালেক্টরেট ভবন, ১১ এন.এস. রোড, ডালহৌসি, কলকাতা - ৭০০০০১",
      timings: "সোমবার–শুক্রবার, সকাল ১০:০০ – বিকাল ৫:৩০ (স্থানীয় ছুটির দিন ব্যতীত)",
      helpline: "উপলব্ধ নয় — BSK পোর্টাল দেখুন",
    },
  },
  "Bangla Sahayata Kendra (BSK) — Howrah Sadar": {
    hi: {
      name: "बांग्ला सहायता केंद्र (BSK) — हावड़ा सदर",
      service_type: "नागरिक सेवा एवं योजना सहायता केंद्र (BSK)",
      address: "हावड़ा समाहरणालय एवं डीएम कार्यालय परिसर, 6 ऋषि बंकिम चंद्र रोड, हावड़ा - 711101",
      timings: "सोमवार–शुक्रवार, सुबह 10:00 बजे – शाम 5:30 बजे",
      helpline: "उपलब्ध नहीं",
    },
    bn: {
      name: "বাংলা সহায়তা কেন্দ্র (BSK) — হাওড়া সদর",
      service_type: "নাগরিক পরিষেবা ও প্রকল্প সহায়তা কেন্দ্র (BSK)",
      address: "হাওড়া কালেক্টরেট ও ডিএম অফিস চত্বর, ৬ ঋষি বঙ্কিমচন্দ্র রোড, হাওড়া - ৭১১১০১",
      timings: "সোমবার–শুক্রবার, সকাল ১০:০০ – বিকাল ৫:৩০",
      helpline: "উপলব্ধ নয়",
    },
  },
  "District Social Welfare Office — North 24 Parganas (Barasat)": {
    hi: {
      name: "जिला समाज कल्याण कार्यालय — उत्तर 24 परगना (बारासात)",
      service_type: "समाज कल्याण, दिव्यांगजन एवं वरिष्ठ नागरिक कार्यालय",
      address: "प्रशासनिक भवन, बारासात जिला मुख्यालय, उत्तर 24 परगना - 700124",
      timings: "सोमवार–शुक्रवार, सुबह 10:30 बजे – शाम 5:00 बजे",
      helpline: "उपलब्ध नहीं",
    },
    bn: {
      name: "জেলা সমাজকল্যাণ দপ্তর — উত্তর ২৪ পরগনা (বারাসাত)",
      service_type: "সমাজকল্যাণ, প্রতিবন্ধী ও প্রবীণ নাগরিক দপ্তর",
      address: "প্রশাসনিক ভবন, বারাসাত জেলা সদর দপ্তর, উত্তর ২৪ পরগনা - ৭০০১২৪",
      timings: "সোমবার–শুক্রবার, সকাল ১০:৩০ – বিকাল ৫:০০",
      helpline: "উপলব্ধ নয়",
    },
  },
  "District Employment Exchange — Darjeeling / Siliguri": {
    hi: {
      name: "जिला रोजगार विनिमय कार्यालय — दार्जिलिंग / सिलीगुड़ी",
      service_type: "रोजगार विनिमय एवं युवा कौशल डेस्क",
      address: "सिलीगुड़ी / दार्जिलिंग जिला रोजगार विनिमय कार्यालय",
      timings: "सोमवार–शुक्रवार, सुबह 10:00 बजे – शाम 5:00 बजे",
      helpline: "उपलब्ध नहीं",
    },
    bn: {
      name: "জেলা কর্মসংস্থান বিনিময় কেন্দ্র — দার্জিলিং / শিলিগুড়ি",
      service_type: "কর্মসংস্থান ও যুব দক্ষতা সহায়তা ডেস্ক",
      address: "শিলিগুড়ি / দার্জিলিং জেলা কর্মসংস্থান দপ্তর",
      timings: "সোমবার–শুক্রবার, সকাল ১০:০০ – বিকাল ৫:০০",
      helpline: "উপলব্ধ নয়",
    },
  },
  "Purba Bardhaman Krishi Bhawan (Block/District Agriculture Office)": {
    hi: {
      name: "पूर्व बर्धमान कृषि भवन (प्रखंड/जिला कृषि कार्यालय)",
      service_type: "किसान सहायता एवं कृषक बंधु हेल्पडेस्क",
      address: "जिला कृषि कार्यालय परिसर, पूर्व बर्धमान - 713101",
      timings: "सोमवार–शुक्रवार, सुबह 10:00 बजे – शाम 5:00 बजे",
      helpline: "1800-180-1551 (किसान कॉल सेंटर - केंद्रीय)",
    },
    bn: {
      name: "পূর্ব বর্ধমান কৃষি ভবন (ব্লক/জেলা কৃষি দপ্তর)",
      service_type: "কৃষক সহায়তা ও কৃষক বন্ধু হেল্পডেস্ক",
      address: "জেলা কৃষি দপ্তর প্রাঙ্গণ, পূর্ব বর্ধমান - ৭১৩১০১",
      timings: "সোমবার–শুক্রবার, সকাল ১০:০০ – বিকাল ৫:০০",
      helpline: "১৮০০-১৮০-১৫৫১ (কিষাণ কল সেন্টার - কেন্দ্রীয়)",
    },
  },
  "Common Service Centre (CSC) Digital Seva — National Network": {
    hi: {
      name: "कॉमन सर्विस सेंटर (CSC) डिजिटल सेवा — राष्ट्रीय नेटवर्क",
      service_type: "कॉमन सर्विस सेंटर (CSC) / ई-गवर्नेंस",
      address: "CSC लोकेटर के माध्यम से नजदीकी अधिकृत ग्राम पंचायत / शहरी CSC खोजें",
      timings: "सुबह 9:30 बजे – शाम 6:00 बजे (स्थानीय VLE अनुसार)",
      helpline: "14599 (CSC टोल-फ्री)",
    },
    bn: {
      name: "কমন সার্ভিস সেন্টার (CSC) ডিজিটাল সেবা — জাতীয় নেটওয়ার্ক",
      service_type: "কমন সার্ভিস সেন্টার (CSC) / ই-গভর্নেন্স",
      address: "CSC লোকেটরের মাধ্যমে নিকটবর্তী অনুমোদিত গ্রাম পঞ্চায়েত বা শহুরে CSC খুঁজুন",
      timings: "সকাল ৯:৩০ – সন্ধ্যা ৬:০০ (স্থানীয় VLE অনুযায়ী)",
      helpline: "১৪৫৯৯ (CSC টোল-ফ্রি)",
    },
  },
};

export function localizeServiceCenter(
  center: ServiceCenter,
  lang: SupportedLanguage
): ServiceCenter {
  if (lang === "en") return center;
  const baseState = localizeStateName(center.state, lang);
  const baseDistrict = localizeDistrictName(center.district, lang);
  const seededPatch = SEEDED_SERVICE_CENTER_LOC[center.name]?.[lang];
  if (seededPatch) {
    return {
      ...center,
      ...seededPatch,
      state: baseState,
      district: baseDistrict,
    };
  }
  if (lang === "hi") {
    const patch = center.center_id ? SERVICE_CENTERS_HI[center.center_id] : undefined;
    if (patch) {
      return {
        ...center,
        ...patch,
        state: baseState,
        district: baseDistrict,
      };
    }
  }
  return {
    ...center,
    state: baseState,
    district: baseDistrict,
  };
}

export function localizePublicFacility(
  fac: PublicFacilityItem,
  lang: SupportedLanguage
): PublicFacilityItem {
  if (lang !== "hi") return fac;
  const scPatch = SERVICE_CENTERS_HI[fac.id];
  const addPatch = ADDITIONAL_FACILITIES_HI[fac.id];
  const state = localizeStateName(fac.state, lang);
  const district = localizeDistrictName(fac.district, lang);

  if (scPatch) {
    return {
      ...fac,
      name: scPatch.name || fac.name,
      department: scPatch.department || fac.department,
      address: scPatch.address || fac.address,
      services: scPatch.services_offered || fac.services,
      workingHours: scPatch.working_hours || fac.workingHours,
      eligibilityOrNote: scPatch.operator_note || fac.eligibilityOrNote,
      state,
      district,
      localBody: fac.localBody ? localizeDistrictName(fac.localBody, lang) : fac.localBody,
    };
  }
  if (addPatch) {
    return {
      ...fac,
      ...addPatch,
      state,
      district,
      localBody: fac.localBody ? localizeDistrictName(fac.localBody, lang) : fac.localBody,
    };
  }
  return { ...fac, state, district };
}

export function localizeFacilityTypeLabel(
  cat: FacilityCategory,
  fallback: string,
  lang: SupportedLanguage
): string {
  if (lang === "hi") return FACILITY_TYPE_LABELS_HI[cat] || fallback;
  if (lang === "bn") return FACILITY_TYPE_LABELS_BN[cat] || fallback;
  return fallback;
}

export function localizeOption(
  kind:
    | "categoryShort"
    | "categoryTitle"
    | "categoryDesc"
    | "categoryAudience"
    | "occupation"
    | "education"
    | "socialCategory"
    | "maritalStatus"
    | "incomeRange"
    | "incomeCategory"
    | "employmentStatus"
    | "gender"
    | "benefitType"
    | "targetBeneficiary"
    | "verificationStatus"
    | "lifecycleStatus"
    | "governmentLevel"
    | "benefitFrequencyType"
    | "applicationStatus",
  value: string,
  lang: SupportedLanguage
): string {
  const catMatch =
    kind === "categoryShort" ||
    kind === "categoryTitle" ||
    kind === "categoryDesc" ||
    kind === "categoryAudience"
      ? CATEGORY_BY_KEY.get(value)
      : undefined;
  const resolvedValue = catMatch ? catMatch.slug : value;

  if (lang === "en" && catMatch) {
    if (kind === "categoryShort") return catMatch.shortTitle;
    if (kind === "categoryTitle") return catMatch.title;
    if (kind === "categoryDesc") return catMatch.description;
    if (kind === "categoryAudience") return catMatch.audience;
  }

  if (lang === "bn") {
    return OPTION_MAPS_BN[kind]?.[resolvedValue] ?? value;
  }
  if (lang !== "hi") return value;
  const maps: Record<string, Record<string, string>> = {
    categoryShort: CATEGORY_SHORT_HI,
    categoryTitle: CATEGORY_TITLE_HI,
    categoryDesc: CATEGORY_DESC_HI,
    categoryAudience: CATEGORY_AUDIENCE_HI,
    occupation: OCCUPATION_OPTIONS_HI,
    education: EDUCATION_OPTIONS_HI,
    socialCategory: SOCIAL_CATEGORY_HI,
    maritalStatus: MARITAL_STATUS_HI,
    incomeRange: INCOME_RANGE_HI,
    incomeCategory: INCOME_CATEGORY_HI,
    employmentStatus: EMPLOYMENT_STATUS_HI,
    gender: GENDER_HI,
    benefitType: BENEFIT_TYPES_HI,
    targetBeneficiary: TARGET_BENEFICIARY_FILTERS_HI,
    verificationStatus: VERIFICATION_STATUS_HI,
    lifecycleStatus: LIFECYCLE_STATUS_HI,
    governmentLevel: GOVERNMENT_LEVEL_HI,
    benefitFrequencyType: BENEFIT_FREQUENCY_TYPE_HI,
    applicationStatus: {
      planned: "योजनाबद्ध / आवेदन तैयारी",
      applied: "आधिकारिक पोर्टल पर आवेदन किया",
      approved: "स्वीकृत / लाभ प्राप्त",
      rejected: "अस्वीकृत / पुनर्विचार आवश्यक",
    } satisfies Record<SchemeApplicationStatus, string>,
  };
  return maps[kind]?.[resolvedValue] ?? value;
}

export function localizeApiMessage(msg: string, lang: SupportedLanguage): string {
  if (lang !== "hi" || !msg) return msg;
  const exactMap: Record<string, string> = {
    "Invalid email/mobile number or password.": "ईमेल/मोबाइल नंबर या पासवर्ड गलत है।",
    "Please enter your password.": "कृपया अपना पासवर्ड दर्ज करें।",
    "Please enter a valid email address or 10-digit Indian mobile number.":
      "कृपया वैध ईमेल पता या 10-अंकीय भारतीय मोबाइल नंबर दर्ज करें।",
    "Your account requires 6-digit OTP verification before signing in with a password.":
      "पासवर्ड से साइन इन करने से पहले आपके खाते का 6-अंकीय OTP सत्यापन आवश्यक है।",
    "Sign in failed. Please try again.": "साइन इन विफल रहा। कृपया पुनः प्रयास करें।",
    "Too many sign-in attempts. Please wait a few minutes before trying again.":
      "साइन इन के बहुत अधिक प्रयास हुए हैं। कृपया कुछ मिनट बाद पुनः प्रयास करें।",
    "Unable to create account right now. Please try again.":
      "अभी खाता नहीं बन सका। कृपया पुनः प्रयास करें।",
    "An account with this email address already exists. Please sign in instead.":
      "इस ईमेल पते से पहले से एक खाता मौजूद है। कृपया साइन इन करें।",
    "An account with this mobile number already exists. Please sign in instead.":
      "इस मोबाइल नंबर से पहले से एक खाता मौजूद है। कृपया साइन इन करें।",
    "An account with this email or mobile number already exists. Please sign in instead.":
      "इस ईमेल या मोबाइल नंबर से पहले से एक खाता मौजूद है। कृपया साइन इन करें।",
    "Please enter a valid email address.": "कृपया एक वैध ईमेल पता दर्ज करें।",
    "Please enter a valid 10-digit Indian mobile number (e.g., 9876543210).":
      "कृपया एक वैध 10-अंकीय भारतीय मोबाइल नंबर दर्ज करें (जैसे 9876543210)।",
    "Please enter either an email address or a 10-digit mobile number.":
      "कृपया कम से कम एक ईमेल पता या 10-अंकीय मोबाइल नंबर दर्ज करें।",
    "Do not enter Aadhaar or PAN numbers during registration.":
      "पंजीकरण के दौरान आधार या पैन नंबर दर्ज न करें।",
    "Invalid verification code.": "अमान्य सत्यापन कोड।",
    "Unable to send verification code.": "सत्यापन कोड भेजने में असमर्थ।",
    "Unable to initiate password reset.": "पासवर्ड रीसेट प्रारंभ नहीं किया जा सका।",
    "Unable to reset password.": "पासवर्ड रीसेट नहीं किया जा सका।",
    "Please sign in to save schemes to your account.":
      "अपने खाते में योजनाएं सहेजने के लिए कृपया साइन इन करें।",
    "Please sign in to save results or update your profile.":
      "परिणाम सहेजने या प्रोफ़ाइल अपडेट करने के लिए कृपया साइन इन करें।",
    "Invalid request": "अमान्य अनुरोध।",
    "Unable to evaluate eligibility.": "पात्रता मूल्यांकन करने में समस्या हुई।",
    "Unable to update saved schemes.": "सहेजी गई योजनाएं अपडेट करने में असमर्थ।",
  };
  if (exactMap[msg]) return exactMap[msg];
  if (msg.includes("OTP verification")) {
    return "खाते के लिए 6-अंकीय OTP सत्यापन आवश्यक है।";
  }
  return msg;
}
