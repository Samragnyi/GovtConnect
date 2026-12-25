"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import {
  Building2,
  Crosshair,
  ExternalLink,
  GraduationCap,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  RotateCcw,
  Search,
  Shield,
  Stethoscope,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

const ATTRIBUTION_ID = "gmp_mcp_codeassist_v1_aistudio";
const DEFAULT_INDIA_CENTER = { lat: 22.9734, lng: 78.6569 };
const DEFAULT_INDIA_ZOOM = 5;
const MAX_RESULTS_PER_CATEGORY = 20;
const MAX_RADIUS_METERS = 50000;

export type FacilityCategoryKey =
  | "all"
  | "govt_office"
  | "hospital"
  | "school"
  | "post_office"
  | "police"
  | "bank";

type SearchableCategoryKey = Exclude<FacilityCategoryKey, "all">;

type CategoryQuery =
  | { mode: "nearby"; types: string[] }
  | { mode: "text"; textQuery: string; includedType?: string };

interface CategoryConfig {
  key: SearchableCategoryKey;
  labelEn: string;
  labelHi: string;
  labelBn: string;
  queries: CategoryQuery[];
  color: string;
  borderColor: string;
  icon: React.ComponentType<{ className?: string }>;
}

const FACILITY_CATEGORIES: CategoryConfig[] = [
  {
    key: "govt_office",
    labelEn: "Govt Offices",
    labelHi: "सरकारी कार्यालय",
    labelBn: "সরকারি অফিস",
    queries: [
      {
        mode: "text",
        textQuery:
          "Government Office BDO SDO Municipality Panchayat Court Seva Kendra Bangla Sahayata Kendra",
      },
    ],
    color: "#0F2744",
    borderColor: "#09182B",
    icon: Landmark,
  },
  {
    key: "hospital",
    labelEn: "Govt Hospitals",
    labelHi: "सरकारी अस्पताल",
    labelBn: "সরকারি হাসপাতাল",
    queries: [
      { mode: "nearby", types: ["hospital"] },
      {
        mode: "text",
        textQuery:
          "Government Hospital Sub Divisional Hospital State General Hospital District Hospital Primary Health Centre CHC Suswasthya Kendra",
      },
    ],
    color: "#DC2626",
    borderColor: "#991B1B",
    icon: Stethoscope,
  },
  {
    key: "school",
    labelEn: "Govt Schools",
    labelHi: "सरकारी स्कूल",
    labelBn: "সরকারি স্কুল",
    queries: [
      { mode: "nearby", types: ["school"] },
      {
        mode: "text",
        textQuery:
          "Government High School Govt Sponsored School Kendriya Vidyalaya Navodaya Primary School Polytechnic ITI",
      },
    ],
    color: "#059669",
    borderColor: "#065F46",
    icon: GraduationCap,
  },
  {
    key: "post_office",
    labelEn: "India Post Offices",
    labelHi: "भारतीय डाकघर",
    labelBn: "ভারতীয় ডাকঘর",
    queries: [{ mode: "nearby", types: ["post_office"] }],
    color: "#D97706",
    borderColor: "#92400E",
    icon: Mail,
  },
  {
    key: "police",
    labelEn: "Police Stations",
    labelHi: "पुलिस स्टेशन",
    labelBn: "থানা / পুলিশ",
    queries: [{ mode: "nearby", types: ["police"] }],
    color: "#1D4ED8",
    borderColor: "#1E40AF",
    icon: Shield,
  },
  {
    key: "bank",
    labelEn: "Govt / PSU Banks",
    labelHi: "सरकारी बैंक",
    labelBn: "সরকারি ব্যাংক",
    queries: [
      {
        mode: "text",
        textQuery:
          "State Bank of India Punjab National Bank Bank of Baroda Canara Bank Union Bank Bank of India Indian Bank Central Bank UCO Bank",
        includedType: "bank",
      },
    ],
    color: "#4F46E5",
    borderColor: "#3730A3",
    icon: Building2,
  },
];

// Strip trailing directional hints like "near govt hospital" so private entities don't pass allowlists
function normalizeNameForGovtCheck(rawName: string): string {
  return rawName
    .toLowerCase()
    .replace(
      /\b(near|opp\.?|opposite|behind|beside|next\s+to|adjacent\s+to|in\s+front\s+of|close\s+to)\s+.+$/i,
      ""
    )
    .trim();
}

const PRIVATE_BLOCKLIST_BY_CATEGORY: Record<SearchableCategoryKey, RegExp> = {
  govt_office:
    /\b(advocate|lawyer|attorney|notary|chartered\s+accountant|tax\s+consultant|gst\s+consultant|xerox|photocopy|cyber\s+cafe|internet\s+cafe|printing\s+press|photo\s+studio|travel\s+agency|real\s+estate|property\s+dealer|insurance\s+agent|consultancy|private|pvt\.?\s*ltd|llp|bjp|tmc|congress|cpim|cpi\(m\)|aap\s+office|party\s+office|social\s+club|gym|fitness|salon|parlour|parlor|restaurant|hotel|pharmacy|medical\s+store|jewellers|motors|garage|coaching|tuition)\b/i,
  hospital:
    /\b(apollo|fortis|max\s+hospital|max\s+super|medanta|manipal|narayana\s+health|narayana\s+hospital|columbia\s+asia|aster|kokilaben|lilavati|hinduja|breach\s+candy|cloudnine|motherhood|rainbow\s+hospital|yashoda|kims|care\s+hospital|continental|ruby\s+hall|desun|medica|amri|peerless|woodlands|belle\s+vue|ck\s+birla|artemis|paras|jaypee|batra|bls|private|pvt\.?\s*ltd|nursing\s+home|polyclinic|diagnostic|pathology|scan\s+cent(re|er)|dental|eye\s+clinic|eye\s+care|eye\s+foundation|skin\s+clinic|hair\s+clinic|cosmetic|ivf|fertility|homoeo\s+clinic|homeo\s+clinic|pharmacy|chemist|medical\s+store|medplus|1mg|wellness\s+clinic|ortho\s+clinic|ent\s+clinic|physio|pet\s+clinic|dr\.\s+|doctor\s+chamber|medical\s+hall|drug\s+store)\b/i,
  school:
    /\b(international\s+school|world\s+school|global\s+school|convent|mission\s+school|st\.?\s*(xavier|joseph|mary|thomas|paul|john|stephen|francis|michael|teresa|patrick|anne|peter|anthony|lawrence|augustine|gonsalves|george|jude|ignatius)|don\s+bosco|montessori|kids\s+play|play\s+school|play\s+house|preschool|pre-school|pre[\s-]?primary|nursery|kindergarten|\bkg\s+school\b|creche|day\s*care|kidzee|eurokids|bachpan|podar|ryan\s+international|delhi\s+public\s+school|\bdps\b|amity|gd\s+goenka|birla\s+high|heritage\s+school|modern\s+high|south\s+point|la\s+martiniere|narayana\s+school|chaitanya|allen|aakash|fiitjee|byju|unacademy|coaching|tuition|tutorial|computer\s+cent(re|er)|pvt|private|foundation\s+school|academy|spoken\s+english|english\s+medium|dance\s+school|music\s+school|driving\s+school|art\s+school|drawing\s+school|yoga\s+school|beauty\s+school|karate|martial\s+arts|holy\s+child|sacred\s+heart|loretto|loreto|assembly\s+of\s+god|shishu\s+niketan|sishu\s+niketan|shishu\s+mandir|sishu\s+mandir|study\s+cent(re|er))\b/i,
  post_office:
    /\b(dtdc|blue\s*dart|bluedart|delhivery|fedex|dhl|ekart|ecom\s+express|xpressbees|shadowfax|professional\s+courier|first\s+flight|trackon|tirupati|anjani|maruti\s+courier|overseas\s+courier|courier|cargo|logistics|packers|movers|pvt|private|parcel\s+shop|stationary|stationery|xerox|cyber)\b/i,
  police:
    /\b(private\s+security|security\s+service|security\s+agency|detective|uniform\s+shop|tailor|bazar|market|colony|quarter|park|bus\s+stop|auto\s+stand|crossing|chowk|club|restaurant|hotel|pharmacy)\b/i,
  bank:
    /\b(hdfc|icici|axis\s+bank|kotak|indusind|yes\s+bank|idfc|bandhan|federal\s+bank|rbl\s+bank|south\s+indian\s+bank|karur\s+vysya|city\s+union|dhanlaxmi|dcb\s+bank|csb\s+bank|karnataka\s+bank|equitas|au\s+small|ujjivan|jana\s+small|suryoday|utkarsh|esaf|fincare|capital\s+small|shivalik|unity\s+small|airtel\s+payments|paytm|fino|muthoot|manappuram|bajaj\s+finserv|shriram|mahindra\s+finance|aditya\s+birla|tata\s+capital|hsbc|citibank|citi\s+bank|standard\s+chartered|deutsche\s+bank|barclays|dbs\s+bank|e-?lobby|cdm\b|kiosk|csp\b|customer\s+service\s+point|bc\s+point|loan\s+agency|finserv|finance\s+ltd|nidhi|microfinance|private|\batm\b)\b/i,
};

const GOVT_ALLOWLIST_BY_CATEGORY: Record<SearchableCategoryKey, RegExp | null> =
  {
    govt_office: null,
    hospital:
      /(government|govt\.?|gov\.|sub[\s-]?divisional|\bs\.?\s*d\.?\s*h\.?\b|\bs\.?\s*d\.?\s*hospital\b|district\s+hospital|state\s+general|\bs\.?\s*g\.?\s*h\.?\b|\bs\.?\s*g\.?\s*hospital\b|general\s+hospital|civil\s+hospital|sadar\s+hospital|medical\s+college|aiims|esic|esi\s+hospital|cghs|railway\s+hospital|army\s+hospital|military\s+hospital|command\s+hospital|cantonment|primary\s+health(care|\s+cent)|rural\s+health|\bp\.?\s*h\.?\s*c\.?\b|\bb\.?\s*p\.?\s*h\.?\s*c\.?\b|\bu\.?\s*p\.?\s*h\.?\s*c\.?\b|community\s+health|\bc\.?\s*h\.?\s*c\.?\b|sub[\s-]?cent(re|er)|suswasthya|su[\s-]?swasthya|swasthya\s+kendra|upa[\s-]?swasthya|health\s+(and|&)\s+wellness|\bhwc\b|ayushman\s+arogya\s+mandir|arogya\s+mandir|rural\s+hospital|\br\.?\s*h\.?\b|block\s+hospital|block\s+primary|matrisadan|matri\s*sadan|municipal\s+hospital|municipality\s+hospital|corporation\s+hospital|urban\s+health|ward\s+health|blood\s+bank|veterinary\s+hospital|animal\s+health\s+cent|\bsvh\b|\bbahc\b|cmoh|bmoh|govt\.?\s+dispensary|tb\s+hospital|chest\s+clinic|safdarjung|rml\s+hospital|lnjp|pgimer|jipmer|nimhans|sskm|rg\s+kar|nrs\s+medical|chittaranjan\s+national|state\s+ayurved|govt\.?\s+homoeo|government\s+homoeo|ayush\s+hospital|anuli[ya]+a?\s+hospital|सरकारी|जिला\s*अस्पताल|सदर|सामुदायिक\s*स्वास्थ्य|प्राथमिक\s*स्वास्थ्य|उप\s*स्वास्थ्य|সরকারি|জেলা\s*হাসপাতাল|মহকুমা|সাব\s*ডিভিশনাল|রাজ্য\s*সাধারণ|অনুলিয়া\s*হাসপাতাল|প্রাথমিক\s*স্বাস্থ্য|গ্রামীণ\s*হাসপাতাল|সুস্বাস্থ্য\s*কেন্দ্র|স্বাস্থ্য\s*কেন্দ্র|উপস্বাস্থ্য\s*কেন্দ্র|মাতৃসদন|ব্লক\s*প্রাথমিক|পশু\s*হাসপাতাল)/i,
    school:
      /(government|govt\.?|g\.?h\.?s\.?s\.?|g\.?s\.?s\.?s\.?|g\.?m\.?s\.?|g\.?p\.?s\.?|kendriya\s+vidyalaya|\bk\.?\s*v\.?\b|jawahar\s+navodaya|navodaya\s+vidyalaya|\bjnv\b|sainik\s+school|army\s+public\s+school|air\s+force\s+school|railway\s+school|rajkiya|sarvodaya|pratibha\s+vikas|\bsose\b|rashtriya|zilla\s+parishad|zilla\s+school|zila\s+school|z\.?\s*p\.?\s*(high\s+)?school|municipal|corporation\s+school|mcd\s+school|ndmc\s+school|bmc\s+school|kasturba\s+gandhi|\bkgbv\b|eklavya\s+model|\bemrs\b|ashram\s+shala|madhyamik|prathmik|uchch?\s+madhyamik|anganwadi|icds|\bf\.?\s*p\.?\s*school\b|\bgsfp\b|\bg\.?s\.?f\.?p|free\s+primary|govt\.?\s+sponsored|government[\s-]sponsored|govt\.?\s+aided|government[\s-]aided|state\s+university|central\s+university|national\s+institute|indian\s+institute|\biit\b|\bnit\b|\biim\b|polytechnic|industrial\s+training\s+institute|\biti\b|govt\.?\s+college|government\s+college|mahavidyalaya|vidyalaya\s+samiti|sarva\s+shiksha|samagra\s+shiksha|\bs\.?s\.?k\.?\b|\bm\.?s\.?k\.?\b|high\s+school|\bh\.?\s*s\.?\s*school|higher\s+secondary|senior\s+secondary|girls['’]?\s+(high\s+)?school|boys['’]?\s+(high\s+)?school|balika\s+vidyalaya|balak\s+vidyalaya|primary\s+school|junior\s+high\s+school|model\s+school|vidyapith|vidya\s+pith|banimandir|bani\s+mandir|siksha\s+niketan|shiksha\s+niketan|vidya\s+mandir|vidyamandir|vidyabhawan|madrasah|madrasa|सरकारी|राजकीय|केंद्रीय\s*विद्यालय|नवोदय|प्राथमिक\s*विद्यालय|माध्यमिक\s*विद्यालय|उच्च\s*विद्यालय|बालिका\s*विद्यालय|जिला\s*स्कूल|সরকারি|অবৈতনিক|প্রাথমিক\s*বিদ্যালয়|কেন্দ্রীয়\s*বিদ্যালয়|নবোদয়|জেলা\s*স্কুল|উচ্চ\s*বিদ্যালয়|বালিকা\s*বিদ্যালয়|মহাবিদ্যালয়|বিদ্যাপীঠ|বিদ্যামন্দির|অঙ্গনওয়াড়ি)/i,
    post_office:
      /(post\s*office|\bg\.?p\.?o\.?\b|\bs\.?p\.?o\.?\b|\bb\.?p\.?o\.?\b|\bh\.?p\.?o\.?\b|\bb\.o\.|\bs\.o\.|\bh\.o\.|sub\s+post|branch\s+post|head\s+post|india\s*post|postal|dak\s*ghar|dakghar|डाकघर|डाक|ডাকঘর|পোস্ট\s*অফিস|হెడ్\s*পোস্ট|সাব\s*পোস্ট|ব্রাঞ্চ\s*পোস্ট)/i,
    police:
      /(police|thana|kotwali|outpost|chowki|fari|\bgrp\b|\brpf\b|\bcrpf\b|\bbsf\b|\bcisf\b|\bssb\b|\bitbp\b|cyber\s+cell|traffic\s+guard|superintendent|sp\s+office|dsp\s+office|dcp\s+office|acp\s+office|sdpo|commissionerate|पुलिस|थाना|कोतवाली|পুলিশ|থানা|ফাঁড়ি)/i,
    bank:
      /(state\s+bank\s+of\s+india|\bsbi\b|punjab\s+national\s+bank|\bpnb\b|bank\s+of\s+baroda|\bbob\b|canara\s+bank|union\s+bank\s+of\s+india|bank\s+of\s+india|\bboi\b|indian\s+bank|central\s+bank\s+of\s+india|indian\s+overseas\s+bank|\biob\b|uco\s+bank|bank\s+of\s+maharashtra|punjab\s+(&|and)\s+sind\s+bank|india\s+post\s+payments\s+bank|\bippb\b|reserve\s+bank\s+of\s+india|\brbi\b|\bnabard\b|\bsidbi\b|bangiya\s+gramin|paschim\s+banga\s+gramin|uttarbanga\s+kshetriya|gramin\s+bank|grameena\s+bank|kshetriya\s+gramin|regional\s+rural\s+bank|state\s+co-?operative\s+bank|district\s+central\s+co-?operative|भारतीय\s*स्टेट\s*बैंक|पंजाब\s*नेशनल\s*बैंक|बैंक\s*ऑफ\s*बड़ौदा|ভারতীয়\s*স্টেট\s*ব্যাংক|পাঞ্জাব\s*ন্যাশনাল\s*ব্যাংক|বঙ্গীয়\s*গ্রামীণ)/i,
  };

function isStrictlyGovernmentFacility(
  name: string,
  category: SearchableCategoryKey
): boolean {
  const cleaned = normalizeNameForGovtCheck(name);
  if (!cleaned) return false;

  const blocklist = PRIVATE_BLOCKLIST_BY_CATEGORY[category];
  if (blocklist.test(cleaned)) {
    if (
      category === "school" &&
      /(army|air\s+force|navy|naval|kendriya|navodaya|sainik)/i.test(cleaned)
    ) {
      // allow defence/central govt public schools
    } else if (
      category === "hospital" &&
      /(sub[\s-]?divisional|\bs\.?\s*d\.?\s*h\.?\b|\bs\.?\s*d\.?\s*hospital\b|state\s+general|district\s+hospital|rural\s+hospital|government\s+hospital|govt\.?\s+hospital|medical\s+college|anuli[ya]+a?\s+hospital)/i.test(
        cleaned
      ) &&
      !/(private|pvt\.?\s*ltd|apollo|fortis|medanta|nursing\s+home|pharmacy|chemist|medical\s+store|medical\s+hall|drug\s+store)/i.test(
        cleaned
      )
    ) {
      // allow govt hospitals whose Google Maps title includes diagnostic/pathology/dental wing text
    } else {
      return false;
    }
  }

  if (
    category === "school" &&
    /\bpublic\s+school\b/i.test(cleaned) &&
    !/(army|air\s+force|navy|naval|kendriya|navodaya|sainik|govt|government|rajkiya|sarvodaya)/i.test(
      cleaned
    )
  ) {
    return false;
  }

  const allowlist = GOVT_ALLOWLIST_BY_CATEGORY[category];
  if (allowlist && !allowlist.test(cleaned)) {
    return false;
  }

  return true;
}

// Verified official government hospitals included when Google Places caps or omits them locally
const VERIFIED_SUPPLEMENTAL_FACILITIES: Array<{
  id: string;
  nameEn: string;
  nameHi: string;
  nameBn: string;
  category: SearchableCategoryKey;
  addressEn: string;
  addressHi: string;
  addressBn: string;
  location: LatLngPoint;
  googleMapsURI: string;
  matchPattern: RegExp;
}> = [
  {
    id: "verified-wb-ranaghat-sdh-anulia",
    nameEn: "Ranaghat Sub-Divisional Hospital (Anulia Hospital)",
    nameHi: "राणाघाट उप-विभागीय अस्पताल (अनुलिया अस्पताल)",
    nameBn: "রানাঘাট মহকুমা হাসপাতাল (অনুলিয়া হাসপাতাল)",
    category: "hospital",
    addressEn:
      "5H83+QCR, Subhas Avenue, Sreenath Pur, Anulia, Ranaghat, Nadia, West Bengal 741201",
    addressHi:
      "5H83+QCR, सुभाष एवेन्यू, श्रीनाथपुर, अनुलिया, राणाघाट, नदिया, पश्चिम बंगाल 741201",
    addressBn:
      "5H83+QCR, সুভাষ অ্যাভিনিউ, শ্রীনাথপুর, অনুলিয়া, রানাঘাট, নদিয়া, পশ্চিমবঙ্গ ৭৪১২০১",
    location: { lat: 23.166987, lng: 88.553516 },
    googleMapsURI:
      "https://www.google.com/maps/search/?api=1&query=Ranaghat+Sub-Divisional+Hospital+Anulia+5H83%2BQCR",
    matchPattern: /(ranaghat.*(sub[\s-]?divisional|s\.?\s*d\.?)|anuli[ya]+a|রাণাঘাট.*মহকুমা|রানাঘাট.*মহকুমা|অনুলিয়া)/i,
  },
];

const FINDER_STATE_STORAGE_KEY = "gc_nearby_finder_state_v1";

const CATEGORY_CONFIG_BY_KEY: Record<SearchableCategoryKey, CategoryConfig> =
  FACILITY_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.key] = item;
      return acc;
    },
    {} as Record<SearchableCategoryKey, CategoryConfig>
  );

const RADIUS_METERS_OPTIONS = [1000, 2000, 5000, 10000, 25000];

function localizeDigits(input: string | number, language: string): string {
  const str = String(input);
  if (language === "hi") {
    return str.replace(/\d/g, (d) => "०१२३४५६७८९"[+d]);
  }
  if (language === "bn") {
    return str.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);
  }
  return str;
}

function formatRadiusLabel(meters: number, language: string): string {
  const km = Math.round(meters / 1000);
  const num = localizeDigits(km, language);
  if (language === "hi") return `${num} किमी`;
  if (language === "bn") return `${num} কিমি`;
  return `${num} km`;
}

interface LatLngPoint {
  lat: number;
  lng: number;
}

interface FacilityItem {
  id: string;
  name: string;
  category: SearchableCategoryKey;
  address: string;
  location: LatLngPoint;
  distanceMeters: number;
  businessStatus: string | null;
  googleMapsURI: string | null;
}

interface CachedSearchResult {
  byCategory: Record<SearchableCategoryKey, FacilityItem[]>;
  cappedByCategory: Record<SearchableCategoryKey, boolean>;
  failedCategories: SearchableCategoryKey[];
}

function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  const text =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === "object"
      ? JSON.stringify(err)
      : String(err);
  return /429|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|QuotaExceededError|OverQuotaMapError/i.test(
    text
  );
}

function emitQuotaExceeded() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
  }
}

function getDistanceMeters(a: LatLngPoint, b: LatLngPoint): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function formatDistance(meters: number, language: string): string {
  if (meters < 1000) {
    const val = localizeDigits(Math.round(meters), language);
    return language === "hi"
      ? `${val} मी`
      : language === "bn"
      ? `${val} মি`
      : `${val} m`;
  }
  const val = localizeDigits((meters / 1000).toFixed(1), language);
  return language === "hi"
    ? `${val} किमी`
    : language === "bn"
    ? `${val} কিমি`
    : `${val} km`;
}

function formatBusinessStatus(
  status: string | null,
  pick: (en: string, hi: string, bn: string) => string
): { label: string; toneClass: string } | null {
  if (!status) return null;
  if (status === "OPERATIONAL") {
    return {
      label: pick("Operational", "संचालित", "চালু"),
      toneClass: "text-emerald-700",
    };
  }
  if (status === "CLOSED_TEMPORARILY") {
    return {
      label: pick("Temporarily closed", "अस्थायी रूप से बंद", "সাময়িকভাবে বন্ধ"),
      toneClass: "text-amber-700",
    };
  }
  if (status === "CLOSED_PERMANENTLY") {
    return {
      label: pick("Permanently closed", "स्थायी रूप से बंद", "স্থায়ীভাবে বন্ধ"),
      toneClass: "text-red-700",
    };
  }
  return null;
}

function RadiusCircle({
  center,
  radiusMeters,
}: {
  center: LatLngPoint | null;
  radiusMeters: number;
}) {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);
  const centerLat = center?.lat ?? null;
  const centerLng = center?.lng ?? null;

  useEffect(() => {
    if (!map || centerLat === null || centerLng === null) {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
      return;
    }

    const point = { lat: centerLat, lng: centerLng };
    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center: point,
        radius: radiusMeters,
        strokeColor: "#0F2744",
        strokeOpacity: 0.45,
        strokeWeight: 1.5,
        fillColor: "#1D4ED8",
        fillOpacity: 0.08,
        clickable: false,
      });
    } else {
      circleRef.current.setMap(map);
      circleRef.current.setCenter(point);
      circleRef.current.setRadius(radiusMeters);
    }

    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, [map, centerLat, centerLng, radiusMeters]);

  return null;
}

function MapViewportController({
  center,
  radiusMeters,
  selectedFacility,
  fitVersion,
}: {
  center: LatLngPoint | null;
  radiusMeters: number;
  selectedFacility: FacilityItem | null;
  fitVersion: number;
}) {
  const map = useMap();
  const coreLib = useMapsLibrary("core");
  const lastFitVersionRef = useRef(-1);
  const hadCenterRef = useRef(false);
  const centerLat = center?.lat ?? null;
  const centerLng = center?.lng ?? null;
  const selLat = selectedFacility?.location.lat ?? null;
  const selLng = selectedFacility?.location.lng ?? null;
  const selId = selectedFacility?.id ?? null;

  useEffect(() => {
    if (!map) return;
    if (centerLat === null || centerLng === null) {
      if (hadCenterRef.current) {
        hadCenterRef.current = false;
        map.panTo(DEFAULT_INDIA_CENTER);
        map.setZoom(DEFAULT_INDIA_ZOOM);
      }
      return;
    }
    hadCenterRef.current = true;
    if (lastFitVersionRef.current === fitVersion) return;
    lastFitVersionRef.current = fitVersion;

    if (coreLib?.LatLngBounds) {
      const latDelta = radiusMeters / 111320;
      const lngDelta =
        radiusMeters /
        (111320 * Math.max(Math.cos((centerLat * Math.PI) / 180), 0.2));
      const bounds = new coreLib.LatLngBounds(
        { lat: centerLat - latDelta, lng: centerLng - lngDelta },
        { lat: centerLat + latDelta, lng: centerLng + lngDelta }
      );
      map.fitBounds(bounds, 36);
    } else {
      map.panTo({ lat: centerLat, lng: centerLng });
      map.setZoom(radiusMeters <= 2000 ? 14 : radiusMeters <= 5000 ? 13 : 11);
    }
  }, [map, coreLib, centerLat, centerLng, radiusMeters, fitVersion]);

  useEffect(() => {
    if (!map || !selId || selLat === null || selLng === null) return;
    map.panTo({ lat: selLat, lng: selLng });
    const currentZoom = map.getZoom() ?? 13;
    if (currentZoom < 14) {
      map.setZoom(14);
    }
  }, [map, selId, selLat, selLng]);

  return null;
}

function FacilityMarker({
  facility,
  categoryLabel,
  isSelected,
  onSelect,
  onClose,
  pick,
  language,
}: {
  facility: FacilityItem;
  categoryLabel: string;
  isSelected: boolean;
  onSelect: (facility: FacilityItem) => void;
  onClose: () => void;
  pick: (en: string, hi: string, bn: string) => string;
  language: string;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const cfg = CATEGORY_CONFIG_BY_KEY[facility.category];
  const statusInfo = formatBusinessStatus(facility.businessStatus, pick);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={facility.location}
        title={facility.name}
        zIndex={isSelected ? 50 : 10}
        onClick={() => onSelect(facility)}
      >
        <Pin
          background={cfg.color}
          borderColor={cfg.borderColor}
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.2 : 0.95}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={270}
          onCloseClick={onClose}
        >
          <div className="space-y-1.5 text-[#0F2744] pr-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              <span
                className="inline-block h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: cfg.color }}
                aria-hidden="true"
              />
              <span style={{ color: cfg.color }}>{categoryLabel}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-slate-600 tabular-nums">
                {formatDistance(facility.distanceMeters, language)}
              </span>
            </div>
            <p className="text-sm font-bold leading-snug text-[#0F2744]">
              {facility.name}
            </p>
            {facility.address && (
              <p className="text-xs text-slate-600 leading-relaxed">
                {facility.address}
              </p>
            )}
            {statusInfo && (
              <p className={`text-[11px] font-medium ${statusInfo.toneClass}`}>
                {statusInfo.label}
              </p>
            )}
            {facility.googleMapsURI && (
              <a
                href={facility.googleMapsURI}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                {pick(
                  "Open in Google Maps",
                  "गूगल मैप्स में खोलें",
                  "গুগল ম্যাপসে খুলুন"
                )}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface FinderInnerProps {
  apiLanguage: string;
}

function NearbyFacilitiesFinderInner({ apiLanguage }: FinderInnerProps) {
  const { language } = useApp();
  const pick = useCallback(
    (en: string, hi: string, bn: string) =>
      language === "hi" ? hi : language === "bn" ? bn : en,
    [language]
  );

  const placesLib = useMapsLibrary("places");

  const [center, setCenter] = useState<LatLngPoint | null>(null);
  const [locationLabel, setLocationLabel] = useState<string>("");
  const [isCurrentLocation, setIsCurrentLocation] = useState(false);
  const [radiusMeters, setRadiusMeters] = useState<number>(5000);
  const [activeCategory, setActiveCategory] =
    useState<FacilityCategoryKey>("all");
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(
    null
  );
  const [fitVersion, setFitVersion] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [geolocating, setGeolocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [loadingFacilities, setLoadingFacilities] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<CachedSearchResult | null>(null);

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastAutocompleteKeyRef = useRef<string>("");
  const lastFetchedKeyRef = useRef<string>("");
  const inFlightRef = useRef<{
    key: string;
    promise: Promise<void>;
  } | null>(null);
  const cacheRef = useRef<Record<string, CachedSearchResult>>({});
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const restoredStateRef = useRef(false);

  // Restore last active finder state after a language-switch reload
  useEffect(() => {
    if (restoredStateRef.current || typeof window === "undefined") return;
    restoredStateRef.current = true;
    try {
      const raw = window.sessionStorage.getItem(FINDER_STATE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        center?: LatLngPoint;
        locationLabel?: string;
        isCurrentLocation?: boolean;
        radiusMeters?: number;
        activeCategory?: FacilityCategoryKey;
      };
      if (
        parsed?.center &&
        typeof parsed.center.lat === "number" &&
        typeof parsed.center.lng === "number"
      ) {
        const nextRadius =
          typeof parsed.radiusMeters === "number" &&
          RADIUS_METERS_OPTIONS.includes(parsed.radiusMeters)
            ? parsed.radiusMeters
            : 5000;
        const nextCategory: FacilityCategoryKey =
          parsed.activeCategory &&
          (parsed.activeCategory === "all" ||
            parsed.activeCategory in CATEGORY_CONFIG_BY_KEY)
            ? parsed.activeCategory
            : "all";
        const useCurr = Boolean(parsed.isCurrentLocation);
        const restoredLabel = useCurr
          ? pick(
              "Your Current Location",
              "आपका वर्तमान स्थान",
              "আপনার বর্তমান অবস্থান"
            )
          : parsed.locationLabel || "";
        queueMicrotask(() => {
          setCenter(parsed.center!);
          setIsCurrentLocation(useCurr);
          setLocationLabel(restoredLabel);
          if (!useCurr && restoredLabel) {
            lastAutocompleteKeyRef.current = `${restoredLabel.trim().toLowerCase()}|${apiLanguage}`;
            setSearchInput(restoredLabel);
          }
          setRadiusMeters(nextRadius);
          setActiveCategory(nextCategory);
          setFitVersion((v) => v + 1);
        });
      }
    } catch {
      // Ignore storage errors
    }
  }, [pick, apiLanguage]);

  const persistFinderState = useCallback(
    (next: {
      center: LatLngPoint;
      locationLabel: string;
      isCurrentLocation: boolean;
      radiusMeters: number;
      activeCategory: FacilityCategoryKey;
    }) => {
      if (typeof window === "undefined") return;
      try {
        window.sessionStorage.setItem(
          FINDER_STATE_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const getCategoryLabel = useCallback(
    (cfg: CategoryConfig) => pick(cfg.labelEn, cfg.labelHi, cfg.labelBn),
    [pick]
  );

  // Debounced Places API (New) Autocomplete suggestions
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (!placesLib || trimmed.length < 3) {
      return;
    }
    const key = `${trimmed.toLowerCase()}|${apiLanguage}`;
    if (lastAutocompleteKeyRef.current === key) return;

    const timer = window.setTimeout(async () => {
      try {
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const { suggestions: nextSuggestions } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: trimmed,
            includedRegionCodes: ["in"],
            language: apiLanguage,
            region: "in",
            sessionToken: sessionTokenRef.current,
          });
        lastAutocompleteKeyRef.current = key;
        setSuggestions(nextSuggestions.slice(0, 5));
        setSuggestionsOpen(true);
      } catch (err) {
        lastAutocompleteKeyRef.current = key;
        if (isQuotaError(err)) {
          emitQuotaExceeded();
        }
        setSuggestions([]);
      }
    }, 550);

    return () => window.clearTimeout(timer);
  }, [placesLib, searchInput, apiLanguage]);

  // Fetch nearby government facilities for all 6 categories once per location+radius
  const activeCenterLat = center?.lat ?? null;
  const activeCenterLng = center?.lng ?? null;
  const centerKey =
    activeCenterLat !== null && activeCenterLng !== null
      ? `govt_only_v5|${activeCenterLat.toFixed(4)},${activeCenterLng.toFixed(4)},${Math.min(
          radiusMeters,
          MAX_RADIUS_METERS
        )},${apiLanguage}`
      : "";

  useEffect(() => {
    if (
      !placesLib ||
      activeCenterLat === null ||
      activeCenterLng === null ||
      !centerKey
    ) {
      return;
    }

    const clampedRadius = Math.min(radiusMeters, MAX_RADIUS_METERS);
    const searchCenter = { lat: activeCenterLat, lng: activeCenterLng };

    const readSessionCachedResult = (): CachedSearchResult | null => {
      if (cacheRef.current[centerKey]) return cacheRef.current[centerKey];
      if (typeof window === "undefined") return null;
      try {
        const raw = window.sessionStorage.getItem("gc_nearby_session_cache_v1");
        if (!raw) return null;
        const store = JSON.parse(raw) as Record<
          string,
          {
            ts: number;
            lat: number;
            lng: number;
            radius: number;
            lang: string;
            data: CachedSearchResult;
          }
        >;
        const now = Date.now();
        const TTL_MS = 10 * 60 * 1000;
        const exact = store[centerKey];
        if (exact && now - exact.ts < TTL_MS) {
          cacheRef.current[centerKey] = exact.data;
          return exact.data;
        }
        // Reuse a cached larger-radius result for the same location & language (0 API calls)
        for (const entry of Object.values(store)) {
          if (now - entry.ts >= TTL_MS) continue;
          if (entry.lang !== apiLanguage) continue;
          if (entry.radius < clampedRadius) continue;
          if (
            getDistanceMeters(searchCenter, { lat: entry.lat, lng: entry.lng }) >
            250
          ) {
            continue;
          }
          const filteredByCategory = {} as Record<
            SearchableCategoryKey,
            FacilityItem[]
          >;
          const cappedByCategory = { ...entry.data.cappedByCategory };
          for (const cfg of FACILITY_CATEGORIES) {
            const items = (entry.data.byCategory[cfg.key] || [])
              .map((item) => ({
                ...item,
                distanceMeters: getDistanceMeters(searchCenter, item.location),
              }))
              .filter((item) => item.distanceMeters <= clampedRadius)
              .sort((a, b) => a.distanceMeters - b.distanceMeters);
            filteredByCategory[cfg.key] = items;
            if (items.length < MAX_RESULTS_PER_CATEGORY) {
              cappedByCategory[cfg.key] = false;
            }
          }
          const derived: CachedSearchResult = {
            byCategory: filteredByCategory,
            cappedByCategory,
            failedCategories: entry.data.failedCategories,
          };
          cacheRef.current[centerKey] = derived;
          return derived;
        }
      } catch {
        // Ignore storage errors
      }
      return null;
    };

    const cached = readSessionCachedResult();
    if (cached) {
      lastFetchedKeyRef.current = centerKey;
      queueMicrotask(() => {
        setResults(cached);
        setSearchError(null);
        setLoadingFacilities(false);
      });
      return;
    }

    if (
      lastFetchedKeyRef.current === centerKey ||
      inFlightRef.current?.key === centerKey
    ) {
      return;
    }

    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) {
        setLoadingFacilities(true);
        setSearchError(null);
      }
    });

    const run = async () => {
      const byCategory: Record<SearchableCategoryKey, FacilityItem[]> = {
        govt_office: [],
        hospital: [],
        school: [],
        post_office: [],
        police: [],
        bank: [],
      };
      const cappedByCategory: Record<SearchableCategoryKey, boolean> = {
        govt_office: false,
        hospital: false,
        school: false,
        post_office: false,
        police: false,
        bank: false,
      };
      const failedCategories: SearchableCategoryKey[] = [];
      let hitQuota = false;

      const latDelta = clampedRadius / 111320;
      const lngDelta =
        clampedRadius /
        (111320 * Math.max(Math.cos((searchCenter.lat * Math.PI) / 180), 0.2));
      const boundsLiteral: google.maps.LatLngBoundsLiteral = {
        south: searchCenter.lat - latDelta,
        north: searchCenter.lat + latDelta,
        west: searchCenter.lng - lngDelta,
        east: searchCenter.lng + lngDelta,
      };

      const fields = [
        "id",
        "displayName",
        "location",
        "formattedAddress",
        "businessStatus",
        "googleMapsURI",
      ];

      const tasks: Array<{
        key: SearchableCategoryKey;
        promise: Promise<{ places: google.maps.places.Place[] }>;
      }> = [];

      for (const cfg of FACILITY_CATEGORIES) {
        for (const q of cfg.queries) {
          if (q.mode === "text") {
            const textRequest: google.maps.places.SearchByTextRequest = {
              textQuery: q.textQuery,
              fields,
              ...(q.includedType ? { includedType: q.includedType } : {}),
              locationRestriction: boundsLiteral,
              maxResultCount: MAX_RESULTS_PER_CATEGORY,
              language: apiLanguage,
              region: "in",
              internalUsageAttributionIds: [ATTRIBUTION_ID],
            };
            tasks.push({
              key: cfg.key,
              promise: placesLib.Place.searchByText(textRequest),
            });
          } else {
            const nearbyRequest: google.maps.places.SearchNearbyRequest = {
              fields,
              locationRestriction: {
                center: searchCenter,
                radius: clampedRadius,
              },
              includedPrimaryTypes: q.types,
              maxResultCount: MAX_RESULTS_PER_CATEGORY,
              rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
              language: apiLanguage,
              region: "in",
              internalUsageAttributionIds: [ATTRIBUTION_ID],
            };
            tasks.push({
              key: cfg.key,
              promise: placesLib.Place.searchNearby(nearbyRequest),
            });
          }
        }
      }

      const settled = await Promise.allSettled(tasks.map((t) => t.promise));

      const seenByCategory: Record<SearchableCategoryKey, Record<string, true>> = {
        govt_office: {},
        hospital: {},
        school: {},
        post_office: {},
        police: {},
        bank: {},
      };
      const succeededCount: Record<SearchableCategoryKey, number> = {
        govt_office: 0,
        hospital: 0,
        school: 0,
        post_office: 0,
        police: 0,
        bank: 0,
      };

      for (let i = 0; i < settled.length; i++) {
        const res = settled[i];
        const cfgKey = tasks[i].key;
        if (res.status === "fulfilled") {
          succeededCount[cfgKey] += 1;
          const places = res.value.places || [];
          if (places.length >= MAX_RESULTS_PER_CATEGORY) {
            cappedByCategory[cfgKey] = true;
          }
          for (const place of places) {
            if (!place.location || !place.id) continue;
            if (seenByCategory[cfgKey][place.id]) continue;
            const rawName = (place.displayName || "").trim();
            if (!rawName || !isStrictlyGovernmentFacility(rawName, cfgKey)) {
              continue;
            }
            const lat =
              typeof place.location.lat === "function"
                ? place.location.lat()
                : Number(place.location.lat);
            const lng =
              typeof place.location.lng === "function"
                ? place.location.lng()
                : Number(place.location.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
            const loc = { lat, lng };
            const dist = getDistanceMeters(searchCenter, loc);
            if (dist > clampedRadius) continue;
            seenByCategory[cfgKey][place.id] = true;
            byCategory[cfgKey].push({
              id: place.id,
              name: rawName,
              category: cfgKey,
              address: place.formattedAddress || "",
              location: loc,
              distanceMeters: dist,
              businessStatus: place.businessStatus ?? null,
              googleMapsURI: place.googleMapsURI ?? null,
            });
          }
        } else if (isQuotaError(res.reason)) {
          hitQuota = true;
        }
      }

      for (const sup of VERIFIED_SUPPLEMENTAL_FACILITIES) {
        const dist = getDistanceMeters(searchCenter, sup.location);
        if (dist > clampedRadius) continue;
        const alreadyPresent = byCategory[sup.category].some(
          (item) =>
            sup.matchPattern.test(item.name) ||
            (getDistanceMeters(item.location, sup.location) < 250 &&
              /(hospital|sdh|হাসপাতাল)/i.test(item.name))
        );
        if (!alreadyPresent) {
          byCategory[sup.category].push({
            id: sup.id,
            name: pick(sup.nameEn, sup.nameHi, sup.nameBn),
            category: sup.category,
            address: pick(sup.addressEn, sup.addressHi, sup.addressBn),
            location: sup.location,
            distanceMeters: dist,
            businessStatus: null,
            googleMapsURI: sup.googleMapsURI,
          });
        }
      }

      for (const cfg of FACILITY_CATEGORIES) {
        if (succeededCount[cfg.key] === 0 && byCategory[cfg.key].length === 0) {
          failedCategories.push(cfg.key);
        } else {
          byCategory[cfg.key].sort((a, b) => a.distanceMeters - b.distanceMeters);
        }
      }

      if (hitQuota) {
        emitQuotaExceeded();
      }

      if (cancelled) return;

      lastFetchedKeyRef.current = centerKey;
      inFlightRef.current = null;

      if (failedCategories.length === FACILITY_CATEGORIES.length) {
        setSearchError(
          hitQuota
            ? pick(
                "Nearby search quota reached right now. Please try again later.",
                "अभी निकटवर्ती खोज की सीमा पूरी हो गई है। कृपया बाद में पुनः प्रयास करें।",
                "এই মুহূর্তে নিকটবর্তী অনুসন্ধানের সীমা পূর্ণ হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।"
              )
            : pick(
                "Unable to load nearby government facilities for this area. Please check your connection or try another location.",
                "इस क्षेत्र के सरकारी केंद्र लोड नहीं हो सके। कृपया अपना कनेक्शन जांचें या दूसरा स्थान चुनें।",
                "এই এলাকার সরকারি কেন্দ্রগুলি লোড করা যায়নি। অনুগ্রহ করে অন্য কোনো এলাকা চেষ্টা করুন।"
              )
        );
        setResults(null);
      } else {
        const nextResult: CachedSearchResult = {
          byCategory,
          cappedByCategory,
          failedCategories,
        };
        cacheRef.current[centerKey] = nextResult;
        if (typeof window !== "undefined") {
          try {
            const raw = window.sessionStorage.getItem(
              "gc_nearby_session_cache_v1"
            );
            const store = raw
              ? (JSON.parse(raw) as Record<string, { ts: number }>)
              : {};
            store[centerKey] = {
              ts: Date.now(),
              lat: searchCenter.lat,
              lng: searchCenter.lng,
              radius: clampedRadius,
              lang: apiLanguage,
              data: nextResult,
            } as { ts: number };
            const entries = Object.entries(store).sort(
              (a, b) => (b[1]?.ts || 0) - (a[1]?.ts || 0)
            );
            const trimmedStore = Object.fromEntries(entries.slice(0, 6));
            window.sessionStorage.setItem(
              "gc_nearby_session_cache_v1",
              JSON.stringify(trimmedStore)
            );
          } catch {
            // Ignore storage errors
          }
        }
        setResults(nextResult);
        setSelectedFacilityId(null);
      }
      setLoadingFacilities(false);
    };

    const promise = run();
    inFlightRef.current = { key: centerKey, promise };

    return () => {
      cancelled = true;
    };
  }, [
    placesLib,
    centerKey,
    activeCenterLat,
    activeCenterLng,
    radiusMeters,
    apiLanguage,
    getCategoryLabel,
    pick,
  ]);

  const applyLocation = useCallback(
    (point: LatLngPoint, label: string, currentLoc = false) => {
      if (label.trim()) {
        lastAutocompleteKeyRef.current = `${label.trim().toLowerCase()}|${apiLanguage}`;
      }
      setLocationError(null);
      setSearchError(null);
      setSelectedFacilityId(null);
      setCenter(point);
      setIsCurrentLocation(currentLoc);
      setLocationLabel(label);
      setFitVersion((v) => v + 1);
      persistFinderState({
        center: point,
        locationLabel: label,
        isCurrentLocation: currentLoc,
        radiusMeters,
        activeCategory,
      });
    },
    [activeCategory, apiLanguage, persistFinderState, radiusMeters]
  );

  const handleUseMyLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError(
        pick(
          "Your browser does not support location detection. Please search your city or PIN code.",
          "आपका ब्राउज़र लोकेशन का समर्थन नहीं करता। कृपया अपना शहर या पिन कोड खोजें।",
          "আপনার ব্রাউজার লোকেশন সাপোর্ট করে না। অনুগ্রহ করে শহর বা পিন কোড লিখুন।"
        )
      );
      return;
    }
    setGeolocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeolocating(false);
        const point = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        const label = pick(
          "Your Current Location",
          "आपका वर्तमान स्थान",
          "আপনার বর্তমান অবস্থান"
        );
        setSearchInput("");
        setSuggestions([]);
        setSuggestionsOpen(false);
        applyLocation(point, label, true);
      },
      (err) => {
        setGeolocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError(
            pick(
              "Location permission was denied. You can search any city, town, or PIN code instead.",
              "लोकेशन अनुमति अस्वीकार की गई। इसके बजाय आप अपना शहर, कस्बा या पिन कोड खोज सकते हैं।",
              "লোকেশনের অনুমতি পাওয়া যায়নি। এর পরিবর্তে শহর, এলাকা বা পিন কোড অনুসন্ধান করুন।"
            )
          );
        } else {
          setLocationError(
            pick(
              "Could not determine your current location. Please search your area below.",
              "आपका वर्तमान स्थान पता नहीं लग सका। कृपया नीचे अपना क्षेत्र खोजें।",
              "আপনার বর্তমান অবস্থান নির্ধারণ করা যায়নি। অনুগ্রহ করে নিচে আপনার এলাকা খুঁজুন।"
            )
          );
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
    );
  }, [applyLocation, pick]);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      const prediction = suggestion.placePrediction;
      if (!prediction) return;
      const displayLabel = prediction.text?.text || searchInput;
      setSuggestionsOpen(false);
      setSuggestions([]);
      setSearchInput(displayLabel);
      setSearchingLocation(true);
      setLocationError(null);

      try {
        const place = prediction.toPlace();
        await place.fetchFields({
          fields: ["displayName", "formattedAddress", "location"],
        });
        sessionTokenRef.current = null;
        if (!place.location) {
          setLocationError(
            pick(
              "Coordinates not available for that selection. Try a nearby town or PIN code.",
              "इस स्थान के निर्देशांक उपलब्ध नहीं हैं। कृपया कोई नजदीकी शहर या पिन कोड चुनें।",
              "এই স্থানের অবস্থান পাওয়া যায়নি। অনুগ্রহ করে নিকটবর্তী শহর বা পিন কোড চেষ্টা করুন।"
            )
          );
          return;
        }
        const lat =
          typeof place.location.lat === "function"
            ? place.location.lat()
            : Number(place.location.lat);
        const lng =
          typeof place.location.lng === "function"
            ? place.location.lng()
            : Number(place.location.lng);
        applyLocation(
          { lat, lng },
          place.formattedAddress || place.displayName || displayLabel
        );
      } catch (err) {
        sessionTokenRef.current = null;
        if (isQuotaError(err)) {
          emitQuotaExceeded();
        }
        setLocationError(
          pick(
            "Unable to load that location. Please try another search.",
            "यह स्थान लोड नहीं हो सका। कृपया दूसरी खोज करें।",
            "এই এলাকা লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।"
          )
        );
      } finally {
        setSearchingLocation(false);
      }
    },
    [applyLocation, pick, searchInput]
  );

  const handleSearchSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = searchInput.trim();
      if (!trimmed || !placesLib) return;
      setSuggestionsOpen(false);
      setSearchingLocation(true);
      setLocationError(null);

      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: trimmed,
          fields: ["displayName", "formattedAddress", "location"],
          region: "in",
          language: apiLanguage,
          maxResultCount: 1,
          internalUsageAttributionIds: [ATTRIBUTION_ID],
        });
        sessionTokenRef.current = null;
        const first = places?.[0];
        if (!first?.location) {
          setLocationError(
            pick(
              `No location found for "${trimmed}". Try a city, district, or 6-digit PIN code.`,
              `"${trimmed}" के लिए कोई स्थान नहीं मिला। कृपया शहर, जिला या 6 अंकों का पिन कोड लिखें।`,
              `"${trimmed}" এর জন্য কোনো অবস্থান পাওয়া যায়নি। শহর, জেলা বা ৬ সংখ্যার পিন কোড লিখুন।`
            )
          );
          return;
        }
        const lat =
          typeof first.location.lat === "function"
            ? first.location.lat()
            : Number(first.location.lat);
        const lng =
          typeof first.location.lng === "function"
            ? first.location.lng()
            : Number(first.location.lng);
        const label = first.formattedAddress || first.displayName || trimmed;
        setSearchInput(label);
        applyLocation({ lat, lng }, label);
      } catch (err) {
        if (isQuotaError(err)) {
          emitQuotaExceeded();
        }
        setLocationError(
          pick(
            "Unable to search that location right now. Please try again.",
            "अभी इस स्थान को खोजा नहीं जा सका। कृपया पुनः प्रयास करें।",
            "এই মুহূর্তে অবস্থান খোঁজা যাচ্ছে না। অনুগ্রহ করে আবার চেষ্টা করুন।"
          )
        );
      } finally {
        setSearchingLocation(false);
      }
    },
    [apiLanguage, applyLocation, pick, placesLib, searchInput]
  );

  const handleClearLocation = useCallback(() => {
    setCenter(null);
    setIsCurrentLocation(false);
    setLocationLabel("");
    setSearchInput("");
    setSuggestions([]);
    setResults(null);
    setSearchError(null);
    setLocationError(null);
    setSelectedFacilityId(null);
    setActiveCategory("all");
    lastFetchedKeyRef.current = "";
    setFitVersion((v) => v + 1);
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(FINDER_STATE_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const handleRadiusChange = useCallback(
    (nextRadius: number) => {
      setRadiusMeters(nextRadius);
      setSelectedFacilityId(null);
      setFitVersion((v) => v + 1);
      if (center) {
        persistFinderState({
          center,
          locationLabel,
          isCurrentLocation,
          radiusMeters: nextRadius,
          activeCategory,
        });
      }
    },
    [activeCategory, center, isCurrentLocation, locationLabel, persistFinderState]
  );

  const handleCategoryChange = useCallback(
    (nextCategory: FacilityCategoryKey) => {
      setActiveCategory(nextCategory);
      setSelectedFacilityId(null);
      if (center) {
        persistFinderState({
          center,
          locationLabel,
          isCurrentLocation,
          radiusMeters,
          activeCategory: nextCategory,
        });
      }
    },
    [center, isCurrentLocation, locationLabel, persistFinderState, radiusMeters]
  );

  const allUniqueFacilities = useMemo(() => {
    if (!results) return [];
    const seen: Record<string, true> = {};
    const combined: FacilityItem[] = [];
    for (const cfg of FACILITY_CATEGORIES) {
      const items = results.byCategory[cfg.key] || [];
      for (const item of items) {
        if (seen[item.id]) continue;
        seen[item.id] = true;
        combined.push(item);
      }
    }
    combined.sort((a, b) => a.distanceMeters - b.distanceMeters);
    return combined;
  }, [results]);

  const anyCategoryCapped = useMemo(() => {
    if (!results) return false;
    return FACILITY_CATEGORIES.some((cfg) => results.cappedByCategory[cfg.key]);
  }, [results]);

  const visibleFacilities = useMemo(() => {
    if (!results) return [];
    if (activeCategory === "all") return allUniqueFacilities;
    return results.byCategory[activeCategory] || [];
  }, [results, activeCategory, allUniqueFacilities]);

  const selectedFacility = useMemo(() => {
    if (!selectedFacilityId) return null;
    return visibleFacilities.find((f) => f.id === selectedFacilityId) || null;
  }, [selectedFacilityId, visibleFacilities]);

  const activeRadiusLabel = formatRadiusLabel(radiusMeters, language);

  return (
    <section
      id="nearby-government-facilities"
      aria-labelledby="nearby-facilities-heading"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h2
            id="nearby-facilities-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]"
          >
            {pick(
              "Government Facilities Near You",
              "आपके नजदीकी सरकारी केंद्र और सुविधाएं",
              "আপনার কাছাকাছি সরকারি প্রতিষ্ঠান ও কেন্দ্র"
            )}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
            {pick(
              "Use your location or search any town, city, or PIN code in India to count and locate government-only offices, hospitals, schools, India Post offices, police stations, and public-sector banks. Private entities are excluded.",
              "अपना स्थान साझा करें या किसी भी शहर, कस्बे या पिन कोड को खोजें ताकि केवल सरकारी कार्यालय, सरकारी अस्पताल, सरकारी स्कूल, भारतीय डाकघर, पुलिस स्टेशन और सरकारी बैंक दिखें। निजी संस्थान शामिल नहीं हैं।",
              "আপনার অবস্থান ব্যবহার করুন অথবা যেকোনো শহর, এলাকা বা পিন কোড অনুসন্ধান করে কেবলমাত্র সরকারি অফিস, সরকারি হাসপাতাল, সরকারি স্কুল, ভারতীয় ডাকঘর, থানা ও সরকারি ব্যাংক দেখুন। বেসরকারি প্রতিষ্ঠান বাদ দেওয়া হয়েছে।"
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={geolocating}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {geolocating ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Crosshair className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {geolocating
              ? pick("Locating...", "स्थान खोजा जा रहा है...", "অবস্থান খোঁজা হচ্ছে...")
              : pick("Use My Location", "मेरा स्थान उपयोग करें", "আমার অবস্থান ব্যবহার করুন")}
          </span>
        </button>
      </div>

      {/* Controls Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Location Search with Autocomplete */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 min-w-0 relative flex gap-2"
            role="search"
            aria-label={pick(
              "Search area for nearby government facilities",
              "निकटवर्ती सरकारी केंद्रों के लिए क्षेत्र खोजें",
              "কাছাকাছি সরকারি কেন্দ্রের জন্য এলাকা খুঁজুন"
            )}
          >
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchInput(val);
                  if (val.trim().length < 2) {
                    setSuggestions([]);
                    setSuggestionsOpen(false);
                  }
                }}
                onFocus={() => {
                  if (suggestions.length > 0) setSuggestionsOpen(true);
                }}
                onBlur={() => {
                  window.setTimeout(() => setSuggestionsOpen(false), 180);
                }}
                placeholder={pick(
                  "Search city, locality, or 6-digit PIN code (e.g. Ranaghat, Kolkata, 110001)",
                  "शहर, इलाका या 6 अंकों का पिन कोड खोजें (जैसे रानाघाट, दिल्ली, ११०००१)",
                  "শহর, এলাকা বা ৬ সংখ্যার পিন কোড লিখুন (যেমন রানাঘাট, কলকাতা, ৭৪১২০১)"
                )}
                className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-[#0F2744] placeholder:text-slate-400 focus:border-[#0F2744] focus:outline-none"
              />

              {suggestionsOpen && suggestions.length > 0 && (
                <ul
                  role="listbox"
                  className="absolute left-0 right-0 top-full z-30 mt-1 rounded-lg border border-slate-200 bg-white shadow-lg divide-y divide-slate-100 overflow-hidden"
                >
                  {suggestions.map((suggestion, idx) => {
                    const text =
                      suggestion.placePrediction?.text?.text ||
                      suggestion.placePrediction?.mainText?.text ||
                      "";
                    if (!text) return null;
                    return (
                      <li key={`${suggestion.placePrediction?.placeId || idx}`}>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => void handleSelectSuggestion(suggestion)}
                          className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm text-[#0F2744] hover:bg-slate-50 cursor-pointer"
                        >
                          <MapPin
                            className="h-3.5 w-3.5 text-slate-400 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{text}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <button
              type="submit"
              disabled={searchingLocation || !searchInput.trim()}
              className="min-h-[44px] rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {searchingLocation ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                pick("Search", "खोजें", "খুঁজুন")
              )}
            </button>
          </form>

          {/* Radius Selector + Clear Control */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 flex-1 sm:flex-initial">
              <label
                htmlFor="nearby-radius-select"
                className="text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                {pick("Radius:", "दायरा:", "ব্যাসার্ধ:")}
              </label>
              <select
                id="nearby-radius-select"
                value={radiusMeters}
                onChange={(e) => handleRadiusChange(Number(e.target.value))}
                className="min-h-[44px] w-full sm:w-auto min-w-[138px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-[#0F2744] focus:border-[#0F2744] focus:outline-none"
              >
                {RADIUS_METERS_OPTIONS.map((meters) => {
                  const radLabel = formatRadiusLabel(meters, language);
                  return (
                    <option key={meters} value={meters}>
                      {pick(
                        `Within ${radLabel}`,
                        `${radLabel} के भीतर`,
                        `${radLabel} এর মধ্যে`
                      )}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex items-center justify-end shrink-0">
              {center ? (
                <button
                  type="button"
                  onClick={handleClearLocation}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#0F2744] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{pick("Clear location", "स्थान हटाएं", "অবস্থান সরান")}</span>
                </button>
              ) : (
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  {pick(
                    "No location selected yet",
                    "अभी कोई स्थान नहीं चुना गया",
                    "এখনও অবস্থান বাছা হয়নি"
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        {locationError && (
          <div className="flex items-start justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <span>{locationError}</span>
            <button
              type="button"
              onClick={() => setLocationError(null)}
              aria-label={pick("Dismiss message", "संदेश बंद करें", "বার্তা বন্ধ করুন")}
              className="text-amber-700 hover:text-amber-950 cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Active Location Indicator & Live Count Breakdown */}
        {center && (
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-2 text-[#0F2744]">
                <MapPin
                  className="h-4 w-4 text-[#0F2744] shrink-0"
                  aria-hidden="true"
                />
                <span className="font-semibold">{locationLabel}</span>
                <span className="text-slate-500">
                  · {pick("Within", "दायरे में:", "সীমা:")} {activeRadiusLabel}
                </span>
              </div>

              {results && !loadingFacilities && (
                <div className="font-bold text-[#0F2744] tabular-nums">
                  {localizeDigits(allUniqueFacilities.length, language)}
                  {anyCategoryCapped ? "+" : ""}{" "}
                  {pick(
                    allUniqueFacilities.length === 1
                      ? "facility found near you"
                      : "facilities found near you",
                    "सरकारी केंद्र व सुविधाएं मिलीं",
                    "টি সরকারি প্রতিষ্ঠান পাওয়া গেছে"
                  )}
                </div>
              )}
            </div>

            {/* Category Count Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
              <button
                type="button"
                onClick={() => handleCategoryChange("all")}
                aria-pressed={activeCategory === "all"}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  activeCategory === "all"
                    ? "border-[#0F2744] bg-[#0F2744] text-white"
                    : "border-slate-200 bg-white text-[#0F2744] hover:border-[#0F2744]"
                }`}
              >
                <div className="text-[11px] font-medium opacity-85 truncate">
                  {pick("All Nearby", "सभी नजदीकी", "সব কাছাকাছি")}
                </div>
                <div className="mt-0.5 text-lg font-bold tabular-nums">
                  {loadingFacilities
                    ? "…"
                    : results
                    ? `${localizeDigits(allUniqueFacilities.length, language)}${
                        anyCategoryCapped ? "+" : ""
                      }`
                    : "—"}
                </div>
              </button>

              {FACILITY_CATEGORIES.map((cfg) => {
                const Icon = cfg.icon;
                const active = activeCategory === cfg.key;
                const count = results?.byCategory[cfg.key]?.length ?? 0;
                const capped = results?.cappedByCategory[cfg.key] ?? false;
                return (
                  <button
                    key={cfg.key}
                    type="button"
                    onClick={() => handleCategoryChange(cfg.key)}
                    aria-pressed={active}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? "border-[#0F2744] bg-[#0F2744] text-white"
                        : "border-slate-200 bg-white text-[#0F2744] hover:border-[#0F2744]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-medium opacity-90">
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{getCategoryLabel(cfg)}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span
                        className="inline-block h-2 w-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: active ? "#FFFFFF" : cfg.color,
                        }}
                        aria-hidden="true"
                      />
                      <span className="text-lg font-bold tabular-nums">
                        {loadingFacilities
                          ? "…"
                          : results
                          ? `${localizeDigits(count, language)}${
                              capped ? "+" : ""
                            }`
                          : "—"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {results && anyCategoryCapped && (
              <p className="text-[11px] text-slate-500">
                {pick(
                  "Categories marked with + reached the per-search display limit of 20 results. Reduce the radius for tighter local counts.",
                  "+ चिह्न वाली श्रेणियाँ २० परिणामों की खोज सीमा तक पहुँच गई हैं। अधिक सटीक स्थानीय गिनती के लिए दायरा कम करें।",
                  "+ চিহ্নিত বিভাগগুলিতে সর্বোচ্চ ২০টি ফলাফল দেখানো হয়েছে। আরও নির্দিষ্ট সংখ্যার জন্য ব্যাসার্ধ কমান।"
                )}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Map + Results Panel */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Google Map */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden h-[420px] sm:h-[480px]">
          <Map
            mapId="DEMO_MAP_ID"
            defaultCenter={DEFAULT_INDIA_CENTER}
            defaultZoom={DEFAULT_INDIA_ZOOM}
            gestureHandling="greedy"
            mapTypeControl={false}
            streetViewControl={false}
            fullscreenControl={true}
            clickableIcons={false}
            internalUsageAttributionIds={[ATTRIBUTION_ID]}
            style={{ width: "100%", height: "100%" }}
          >
            <MapViewportController
              center={center}
              radiusMeters={radiusMeters}
              selectedFacility={selectedFacility}
              fitVersion={fitVersion}
            />
            <RadiusCircle center={center} radiusMeters={radiusMeters} />

            {/* User Location Marker */}
            {center && (
              <AdvancedMarker
                position={center}
                title={
                  locationLabel ||
                  pick("Selected location", "चुना गया स्थान", "নির্বাচিত অবস্থান")
                }
                zIndex={100}
              >
                <div
                  className="h-4 w-4 rounded-full border-2 border-white bg-[#1D4ED8] shadow-md ring-4 ring-[#1D4ED8]/25"
                  aria-hidden="true"
                />
              </AdvancedMarker>
            )}

            {/* Facility Markers */}
            {visibleFacilities.map((facility) => {
              const cfg = CATEGORY_CONFIG_BY_KEY[facility.category];
              return (
                <FacilityMarker
                  key={`${facility.category}:${facility.id}`}
                  facility={facility}
                  categoryLabel={getCategoryLabel(cfg)}
                  isSelected={selectedFacilityId === facility.id}
                  onSelect={(item) => {
                    setSelectedFacilityId(item.id);
                  }}
                  onClose={() => setSelectedFacilityId(null)}
                  pick={pick}
                  language={language}
                />
              );
            })}
          </Map>
        </div>

        {/* Right-Side Live List / Prompt */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white flex flex-col h-[420px] sm:h-[480px] overflow-hidden">
          {!center ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-[#0F2744]">
                <MapPin className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5 max-w-sm">
                <h3 className="text-base font-bold text-[#0F2744]">
                  {pick(
                    "See how many facilities are near you",
                    "देखें आपके पास कितने सरकारी केंद्र हैं",
                    "দেখুন আপনার আশেপাশে কতগুলি সরকারি কেন্দ্র আছে"
                  )}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {pick(
                    "Click below to use your current location or search your town/PIN code above. Counts and directions are fetched live from Google Maps.",
                    "अपना वर्तमान स्थान उपयोग करने के लिए नीचे क्लिक करें या ऊपर अपना शहर/पिन कोड खोजें। गिनती और दिशा-निर्देश गूगल मैप्स से लाइव मिलते हैं।",
                    "আপনার বর্তমান অবস্থান ব্যবহার করতে নিচে ক্লিক করুন অথবা উপরে শহর/পিন কোড লিখুন। সংখ্যা ও দিকনির্দেশ সরাসরি গুগল ম্যাপস থেকে দেখানো হয়।"
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={geolocating}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] transition-colors cursor-pointer disabled:opacity-60"
              >
                {geolocating ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Crosshair className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {pick(
                    "Find Facilities Near Me",
                    "मेरे आस-पास के केंद्र खोजें",
                    "আমার কাছের কেন্দ্র খুঁজুন"
                  )}
                </span>
              </button>
              <p className="text-[11px] text-slate-500 max-w-xs">
                {pick(
                  "Your location is only used in your browser to search nearby facilities and is never stored on our servers.",
                  "आपका स्थान केवल आपके ब्राउज़र में आस-पास के केंद्र खोजने के लिए उपयोग होता है और कभी सहेजा नहीं जाता।",
                  "আপনার অবস্থান শুধুমাত্র ব্রাউজারে কাছাকাছি কেন্দ্র খোঁজার জন্য ব্যবহৃত হয় এবং সংরক্ষিত হয় না।"
                )}
              </p>
            </div>
          ) : loadingFacilities ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <Loader2
                className="h-7 w-7 animate-spin text-[#0F2744]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#0F2744]">
                {pick(
                  "Checking nearby government facilities...",
                  "आपके आस-पास के सरकारी केंद्र खोजे जा रहे हैं...",
                  "কাছাকাছি সরকারি কেন্দ্রগুলি খোঁজা হচ্ছে..."
                )}
              </p>
              <p className="text-xs text-slate-500">
                {pick(
                  `Searching within ${activeRadiusLabel}`,
                  `${activeRadiusLabel} के दायरे में खोज`,
                  `${activeRadiusLabel} ব্যাসার্ধের মধ্যে খোঁজা হচ্ছে`
                )}
              </p>
            </div>
          ) : searchError ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0F2744]">
                {searchError}
              </p>
              <button
                type="button"
                onClick={handleClearLocation}
                className="inline-flex min-h-[38px] items-center rounded-lg border border-[#0F2744] bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white cursor-pointer"
              >
                {pick("Try another location", "दूसरा स्थान चुनें", "অন্য এলাকা চেষ্টা করুন")}
              </button>
            </div>
          ) : visibleFacilities.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[#0F2744]">
                {pick(
                  `No facilities found in this category within ${activeRadiusLabel}.`,
                  `${activeRadiusLabel} के भीतर इस श्रेणी में कोई केंद्र नहीं मिला।`,
                  `${activeRadiusLabel} ব্যাসার্ধের মধ্যে এই বিভাগে কোনো কেন্দ্র পাওয়া যায়নি।`
                )}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {activeCategory !== "all" && (
                  <button
                    type="button"
                    onClick={() => handleCategoryChange("all")}
                    className="inline-flex min-h-[38px] items-center rounded-lg border border-[#0F2744] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white cursor-pointer"
                  >
                    {pick("Show all categories", "सभी श्रेणियां देखें", "সব বিভাগ দেখুন")}
                  </button>
                )}
                {radiusMeters < 25000 && (
                  <button
                    type="button"
                    onClick={() => handleRadiusChange(25000)}
                    className="inline-flex min-h-[38px] items-center rounded-lg bg-[#0F2744] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] cursor-pointer"
                  >
                    {pick(
                      "Expand to 25 km",
                      "दायरा २५ किमी बढ़ाएं",
                      "ব্যাসার্ধ ২৫ কিমি করুন"
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 px-4 py-3 flex items-center justify-between gap-2 bg-slate-50/70">
                <span className="text-xs font-semibold text-[#0F2744]">
                  {activeCategory === "all"
                    ? pick("Nearest Facilities", "सबसे नजदीकी केंद्र", "সবচেয়ে কাছের কেন্দ্র")
                    : getCategoryLabel(CATEGORY_CONFIG_BY_KEY[activeCategory])}
                </span>
                <span className="text-xs text-slate-600 tabular-nums">
                  {localizeDigits(visibleFacilities.length, language)}{" "}
                  {pick("sorted by distance", "दूरी के अनुसार", "দূরত্ব অনুযায়ী")}
                </span>
              </div>

              <div
                ref={listContainerRef}
                className="flex-1 overflow-y-auto divide-y divide-slate-100"
              >
                {visibleFacilities.map((facility) => {
                  const cfg = CATEGORY_CONFIG_BY_KEY[facility.category];
                  const isSelected = selectedFacilityId === facility.id;
                  const statusInfo = formatBusinessStatus(
                    facility.businessStatus,
                    pick
                  );
                  return (
                    <div
                      key={`${facility.category}:${facility.id}`}
                      className={`p-4 space-y-2 transition-colors ${
                        isSelected ? "bg-slate-50" : "hover:bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                            <span
                              className="inline-block h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: cfg.color }}
                              aria-hidden="true"
                            />
                            <span style={{ color: cfg.color }}>
                              {getCategoryLabel(cfg)}
                            </span>
                            {statusInfo && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="text-slate-300"
                                >
                                  ·
                                </span>
                                <span className={statusInfo.toneClass}>
                                  {statusInfo.label}
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="mt-0.5 text-sm font-bold text-[#0F2744] leading-snug">
                            {facility.name}
                          </h3>
                        </div>
                        <span className="text-xs font-semibold text-[#0F2744] tabular-nums whitespace-nowrap shrink-0">
                          {formatDistance(facility.distanceMeters, language)}
                        </span>
                      </div>

                      {facility.address && (
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                          {facility.address}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setSelectedFacilityId(facility.id)}
                          className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                            isSelected
                              ? "border-[#0F2744] bg-[#0F2744] text-white"
                              : "border-[#0F2744] bg-white text-[#0F2744] hover:bg-[#0F2744] hover:text-white"
                          }`}
                        >
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          <span>
                            {pick("Show on Map", "मानचित्र पर देखें", "মানচিত্রে দেখুন")}
                          </span>
                        </button>

                        {facility.googleMapsURI && (
                          <a
                            href={facility.googleMapsURI}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#0F2744] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors"
                          >
                            <span>
                              {pick("Directions", "दिशा-निर्देश", "দিকনির্দেশ")}
                            </span>
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-[11px] text-slate-600 leading-relaxed max-w-2xl">
          {pick(
            "Strict government-only filter active: private hospitals, private schools, private banks, and private couriers are excluded. For complete official records including unmapped rural sub-centres and primary schools, verify via official national registries:",
            "केवल सरकारी फ़िल्टर सक्रिय: निजी अस्पताल, निजी स्कूल, निजी बैंक और निजी कूरियर हटा दिए गए हैं। ग्रामीण उप-स्वास्थ्य केंद्रों और प्राथमिक स्कूलों सहित पूर्ण आधिकारिक सूची के लिए राष्ट्रीय पोर्टल देखें:",
            "কেবল সরকারি ফিল্টার চালু রয়েছে: বেসরকারি হাসপাতাল, স্কুল, ব্যাংক ও কুরিয়ার বাদ দেওয়া হয়েছে। গ্রামীণ উপস্বাস্থ্য কেন্দ্র ও প্রাথমিক স্কুল সহ সম্পূর্ণ সরকারি তালিকার জন্য অফিসিয়াল রেজিস্ট্রি দেখুন:"
          )}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-[#0F2744] shrink-0">
          <a
            href="https://facility.abdm.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            {pick("Health Registry", "स्वास्थ्य रजिस्ट्री", "স্বাস্থ্য রেজিস্ট্রি")}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://kys.udiseplus.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            {pick("UDISE+ Schools", "UDISE+ स्कूल", "UDISE+ স্কুল")}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://igod.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            {pick("Govt Offices", "सरकारी कार्यालय", "সরকারি অফিস")}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://www.indiapost.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            {pick("India Post", "भारतीय डाक", "ভারতীয় ডাক")}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

const MAPS_RELOAD_GUARD_KEY = "gc_maps_lang_reloading";
const subscribeClientReady = () => () => {};
const getClientReady = () => true;
const getServerReady = () => false;

function readPersistedClientLanguage(): "en" | "hi" | "bn" | null {
  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem("gc_language");
      if (stored === "en" || stored === "hi" || stored === "bn") return stored;
    } catch {
      // ignore storage errors
    }
  }
  if (typeof document !== "undefined") {
    const match = document.cookie.match(/(?:^|;\s*)gc_language=(en|hi|bn)/);
    if (match?.[1] === "en" || match?.[1] === "hi" || match?.[1] === "bn") {
      return match[1];
    }
  }
  return null;
}

function getLoadedMapsLanguage(): string | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & { __gcMapsLoadedLang?: string };
  if (w.__gcMapsLoadedLang) return w.__gcMapsLoadedLang;
  if (typeof document !== "undefined") {
    const script = document.querySelector<HTMLScriptElement>(
      'script[src*="maps.googleapis.com"]'
    );
    if (script?.src) {
      try {
        return new URL(script.src).searchParams.get("language") || "en";
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function NearbyFacilitiesFinder({ apiKey }: { apiKey: string }) {
  const { language } = useApp();
  const isClient = useSyncExternalStore(
    subscribeClientReady,
    getClientReady,
    getServerReady
  );

  // Resolve persisted client language synchronously before injecting Google Maps SDK
  // so the SDK never boots in stale SSR "en" inside cross-site iframes.
  const persistedLang = isClient ? readPersistedClientLanguage() : null;
  const resolvedLang: "en" | "hi" | "bn" =
    persistedLang || (language === "hi" ? "hi" : language === "bn" ? "bn" : "en");
  const apiLanguage: "en" | "hi" | "bn" =
    language === "hi" || language === "bn" || language === "en"
      ? language
      : resolvedLang;

  const effectiveLanguage =
    persistedLang && persistedLang !== language ? persistedLang : apiLanguage;

  const pick = (en: string, hi: string, bn: string) =>
    effectiveLanguage === "hi" ? hi : effectiveLanguage === "bn" ? bn : en;

  const loadedLang = isClient ? getLoadedMapsLanguage() : null;
  const needsReload = Boolean(loadedLang && loadedLang !== effectiveLanguage);

  useEffect(() => {
    if (!isClient || !apiKey) return;
    const currentLoaded = getLoadedMapsLanguage();
    const w = window as Window & { __gcMapsLoadedLang?: string };
    if (!currentLoaded) {
      w.__gcMapsLoadedLang = effectiveLanguage;
      try {
        window.sessionStorage.removeItem(MAPS_RELOAD_GUARD_KEY);
      } catch {
        // ignore storage errors
      }
      return;
    }
    if (currentLoaded === effectiveLanguage) {
      w.__gcMapsLoadedLang = effectiveLanguage;
      try {
        window.sessionStorage.removeItem(MAPS_RELOAD_GUARD_KEY);
      } catch {
        // ignore storage errors
      }
      return;
    }
    // Maps SDK was already loaded in a different language — reload once cleanly.
    let guard: string | null = null;
    try {
      guard = window.sessionStorage.getItem(MAPS_RELOAD_GUARD_KEY);
    } catch {
      guard = null;
    }
    if (guard !== effectiveLanguage) {
      try {
        window.sessionStorage.setItem(MAPS_RELOAD_GUARD_KEY, effectiveLanguage);
      } catch {
        // ignore storage errors
      }
      window.location.reload();
    }
  }, [isClient, apiKey, effectiveLanguage]);

  if (!apiKey) {
    return (
      <section
        id="nearby-government-facilities"
        aria-labelledby="nearby-facilities-heading"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center space-y-2">
          <h2
            id="nearby-facilities-heading"
            className="text-xl font-bold text-[#0F2744]"
          >
            {pick(
              "Government Facilities Near You",
              "आपके नजदीकी सरकारी केंद्र और सुविधाएं",
              "আপনার কাছাকাছি সরকারি প্রতিষ্ঠান ও কেন্দ্র"
            )}
          </h2>
          <p className="text-sm text-slate-600">
            {pick(
              "Maps service is currently unavailable. Please configure your Google Maps API key and reload the page.",
              "मैप्स सेवा अभी उपलब्ध नहीं है। कृपया अपनी गूगल मैप्स API कुंजी कॉन्फ़िगर करें और पेज रीलोड करें।",
              "ম্যাপস পরিষেবা এই মুহূর্তে উপলব্ধ নয়। অনুগ্রহ করে গুগল ম্যাপস API কী সেট করে পেজটি পুনরায় লোড করুন।"
            )}
          </p>
        </div>
      </section>
    );
  }

  if (!isClient || needsReload) {
    return (
      <section
        id="nearby-government-facilities"
        aria-labelledby="nearby-facilities-heading"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2
              id="nearby-facilities-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]"
            >
              {pick(
                "Government Facilities Near You",
                "आपके नजदीकी सरकारी केंद्र और सुविधाएं",
                "আপনার কাছাকাছি সরকারি প্রতিষ্ঠান ও কেন্দ্র"
              )}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              {pick(
                "Use your location or search any town, city, or PIN code in India to count and locate government-only offices, hospitals, schools, India Post offices, police stations, and public-sector banks. Private entities are excluded.",
                "अपना स्थान साझा करें या किसी भी शहर, कस्बे या पिन कोड को खोजें ताकि केवल सरकारी कार्यालय, सरकारी अस्पताल, सरकारी स्कूल, भारतीय डाकघर, पुलिस स्टेशन और सरकारी बैंक दिखें। निजी संस्थान शामिल नहीं हैं।",
                "আপনার অবস্থান ব্যবহার করুন অথবা যেকোনো শহর, এলাকা বা পিন কোড অনুসন্ধান করে কেবলমাত্র সরকারি অফিস, সরকারি হাসপাতাল, সরকারি স্কুল, ভারতীয় ডাকঘর, থানা ও সরকারি ব্যাংক দেখুন। বেসরকারি প্রতিষ্ঠান বাদ দেওয়া হয়েছে।"
              )}
            </p>
          </div>
          <div className="min-h-[44px] w-44 rounded-lg bg-slate-200 shrink-0" />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="h-[44px] rounded-lg bg-slate-100" />
        </div>
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white flex items-center justify-center gap-3 text-sm text-slate-600 h-[420px] sm:h-[480px]">
            <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>
              {pick("Loading map...", "मैप लोड हो रहा है...", "ম্যাপ লোড হচ্ছে...")}
            </span>
          </div>
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white h-[420px] sm:h-[480px]" />
        </div>
        <div className="mt-4 rounded-xl border border-slate-200 bg-white h-[68px]" />
      </section>
    );
  }

  return (
    <APIProvider
      key={effectiveLanguage}
      apiKey={apiKey}
      language={effectiveLanguage}
      region="IN"
      libraries={["places", "marker"]}
    >
      <NearbyFacilitiesFinderInner apiLanguage={effectiveLanguage} />
    </APIProvider>
  );
}
