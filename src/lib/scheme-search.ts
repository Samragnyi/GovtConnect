import { CATEGORY_MAP } from "@/lib/constants/categories";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/geography";
import type { SupportedLanguage } from "@/lib/i18n";
import {
  localizeDistrictName,
  localizeOption,
  localizeScheme,
  localizeStateName,
} from "@/lib/locales/helpers";
import type { Scheme } from "@/lib/types";

export type GenderFilterValue = "All" | "Male" | "Female" | "Other";

const EXPLICIT_FEMALE_QUERY_RE =
  /(\b(woman|women|girl|girls|daughter|daughters|wife|mother|mothers|sister|sisters|female|bride|kanyashree|rupashree|annapurna|arnopurna|lakshmi|lakshmir|mahila|balika|nari|maa|mom|mummy|ma)\b|महिला|लड़की|बालिका|कन्या|अन्नपूर्णा|कन्याश्री|रूपश्री|माँ|मां|মহিলা|নারী|কন্যা|মেয়ে|মেয়ে|বিবাহ|স্ত্রী|মা|কন্যাশ্রী|রূপশ্রী|অন্নপূর্ণা|লক্ষ্মীর)/iu;

const EXPLICIT_MALE_QUERY_RE =
  /(\b(man|men|boy|boys|son|sons|husband|father|fathers|male|purush)\b|पुरुष|लड़का|পুরুষ|ছেলে)/iu;

export function profileGenderToFilter(
  profileGender?: string | null
): GenderFilterValue {
  const normalized = (profileGender || "").trim().toLowerCase();
  if (normalized === "male") return "Male";
  if (normalized === "female") return "Female";
  if (normalized === "other") return "Other";
  return "All";
}

export function detectQueryGenderIntent(query: string): {
  explicitFemale: boolean;
  explicitMale: boolean;
} {
  const q = query.trim();
  if (!q) {
    return { explicitFemale: false, explicitMale: false };
  }
  return {
    explicitFemale: EXPLICIT_FEMALE_QUERY_RE.test(q),
    explicitMale: EXPLICIT_MALE_QUERY_RE.test(q),
  };
}

export function isSchemeCompatibleWithProfileGender(
  scheme: Scheme,
  profileGender?: string | null,
  query = ""
): boolean {
  if (scheme.gender_requirement === "Any") {
    return true;
  }

  const intent = detectQueryGenderIntent(query);

  // Explicit single-gender query intent overrides profile default safely:
  // e.g. asking "schemes for ma / daughter / Kanyashree" excludes Male-only schemes.
  if (intent.explicitFemale && !intent.explicitMale) {
    return scheme.gender_requirement !== "Male";
  }
  if (intent.explicitMale && !intent.explicitFemale) {
    return scheme.gender_requirement !== "Female";
  }

  const normalized = (profileGender || "").trim().toLowerCase();
  if (
    normalized !== "male" &&
    normalized !== "female" &&
    normalized !== "other"
  ) {
    return true;
  }

  if (normalized === "male") {
    if (scheme.gender_requirement === "Female" && !intent.explicitFemale) {
      return false;
    }
    return true;
  }

  if (normalized === "female") {
    if (scheme.gender_requirement === "Male" && !intent.explicitMale) {
      return false;
    }
    return true;
  }

  // normalized === "other"
  if (scheme.gender_requirement === "Female" && !intent.explicitFemale) {
    return false;
  }
  if (scheme.gender_requirement === "Male" && !intent.explicitMale) {
    return false;
  }
  return true;
}

export type BenefitTypeFilter =
  | "All"
  | "cash_transfer"
  | "scholarship"
  | "loan_credit"
  | "health_cover"
  | "housing_subsidy"
  | "skill_training"
  | "assistive_aid";

export type AgeGroupFilter =
  | "All"
  | "children_teens"
  | "young_adults"
  | "adults"
  | "seniors";

export type IncomeBracketFilter =
  | "All"
  | "up_to_1l"
  | "up_to_2_5l"
  | "up_to_5l"
  | "up_to_8l"
  | "above_8l";

export type SortOption =
  | "most_relevant"
  | "recently_verified"
  | "alphabetical"
  | "deadline"
  | "newly_added";

export const BENEFIT_TYPE_OPTIONS: Array<{
  value: BenefitTypeFilter;
  label: string;
}> = [
  { value: "All", label: "All Benefit Types" },
  { value: "cash_transfer", label: "Cash Transfer & Pension" },
  { value: "scholarship", label: "Scholarship & Academic Stipend" },
  { value: "loan_credit", label: "Subsidized Loan & Credit" },
  { value: "health_cover", label: "Cashless Health Insurance" },
  { value: "housing_subsidy", label: "Housing Grant & Subsidy" },
  { value: "skill_training", label: "Skill Training & Livelihood" },
  { value: "assistive_aid", label: "Assistive Devices & PwD Aid" },
];

export const AGE_GROUP_OPTIONS: Array<{
  value: AgeGroupFilter;
  label: string;
  min: number | null;
  max: number | null;
}> = [
  { value: "All", label: "All Age Groups", min: null, max: null },
  { value: "children_teens", label: "Children & Teens (0–17 yrs)", min: 0, max: 17 },
  { value: "young_adults", label: "Youth & Young Adults (18–25 yrs)", min: 18, max: 25 },
  { value: "adults", label: "Adults (26–59 yrs)", min: 26, max: 59 },
  { value: "seniors", label: "Senior Citizens (60+ yrs)", min: 60, max: 120 },
];

export const INCOME_BRACKET_OPTIONS: Array<{
  value: IncomeBracketFilter;
  label: string;
  ceilingInr: number | null;
}> = [
  { value: "All", label: "Any Annual Family Income", ceilingInr: null },
  { value: "up_to_1l", label: "Up to ₹1,00,000 / year", ceilingInr: 100000 },
  { value: "up_to_2_5l", label: "Up to ₹2,50,000 / year", ceilingInr: 250000 },
  { value: "up_to_5l", label: "Up to ₹5,00,000 / year", ceilingInr: 500000 },
  { value: "up_to_8l", label: "Up to ₹8,00,000 / year", ceilingInr: 800000 },
  { value: "above_8l", label: "Above ₹8,00,000 / year", ceilingInr: 800001 },
];

export const SOCIAL_CATEGORY_FILTER_OPTIONS = [
  { value: "All", label: "All Social Categories" },
  { value: "General", label: "General" },
  { value: "SC", label: "SC (Scheduled Caste)" },
  { value: "ST", label: "ST (Scheduled Tribe)" },
  { value: "OBC", label: "OBC (Other Backward Class)" },
  { value: "EWS", label: "EWS (Economically Weaker Section)" },
  { value: "Minority", label: "Minority" },
  { value: "PwD", label: "PwD (Benchmark Disability)" },
] as const;

export const APPLICATION_STATUS_OPTIONS = [
  { value: "All", label: "All Application Statuses" },
  { value: "verified_open", label: "Verified Open Only" },
  { value: "active", label: "Active Record (Check Portal Dates)" },
  { value: "upcoming", label: "Upcoming" },
  { value: "closed", label: "Closed" },
  { value: "under_review", label: "Under Review / Unverified Dates" },
] as const;

export const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "most_relevant", label: "Most Relevant" },
  { value: "recently_verified", label: "Recently Verified" },
  { value: "alphabetical", label: "Alphabetical (A–Z)" },
  { value: "deadline", label: "Application Deadline" },
  { value: "newly_added", label: "Newly Added" },
];

export function deriveBenefitTypes(
  scheme: Scheme,
  lang: SupportedLanguage = "en"
): {
  keys: BenefitTypeFilter[];
  primaryLabel: string;
} {
  const hay = [
    scheme.name,
    scheme.financial_assistance,
    ...scheme.benefits,
    scheme.description,
  ]
    .join(" ")
    .toLowerCase();

  const keys = new Set<BenefitTypeFilter>();

  if (
    hay.includes("loan") ||
    hay.includes("credit") ||
    hay.includes("mudra")
  ) {
    keys.add("loan_credit");
  }
  if (
    scheme.category === "scholarships" ||
    hay.includes("scholarship") ||
    hay.includes("stipend") ||
    hay.includes("tuition")
  ) {
    keys.add("scholarship");
  }
  if (
    scheme.category === "healthcare" ||
    hay.includes("hospitalization") ||
    hay.includes("health cover") ||
    hay.includes("health assurance")
  ) {
    keys.add("health_cover");
  }
  if (
    hay.includes("awas") ||
    hay.includes("housing") ||
    hay.includes("pucca house")
  ) {
    keys.add("housing_subsidy");
  }
  const isDirectAllowance =
    hay.includes("unemployment allowance") || hay.includes("yuva sathi");
  if (
    (scheme.category === "employment-skills" && !isDirectAllowance) ||
    hay.includes("skill") ||
    hay.includes("training") ||
    hay.includes("livelihood")
  ) {
    keys.add("skill_training");
  }
  if (
    scheme.category === "disability" ||
    hay.includes("assistive") ||
    hay.includes("udid")
  ) {
    keys.add("assistive_aid");
  }
  if (
    hay.includes("dbt") ||
    hay.includes("grant") ||
    hay.includes("pension") ||
    hay.includes("installment") ||
    hay.includes("₹")
  ) {
    if (!keys.has("loan_credit") || hay.includes("subsidy") || hay.includes("grant")) {
      keys.add("cash_transfer");
    }
  }

  if (keys.size === 0) {
    keys.add("cash_transfer");
  }

  const pick = (en: string, hi: string, bn: string) =>
    lang === "hi" ? hi : lang === "bn" ? bn : en;

  const ordered = Array.from(keys);
  const labelMap: Record<BenefitTypeFilter, string> = {
    All: pick("General Benefit", "सामान्य लाभ", "সাধারণ সুবিধা"),
    cash_transfer: pick("Direct Cash / Pension", "सीधी नकद / पेंशन", "সরাসরি নগদ / পেনশন"),
    scholarship: pick("Scholarship / Academic Aid", "छात्रवृत्ति / शैक्षिक सहायता", "বৃত্তি / শিক্ষাগত সহায়তা"),
    loan_credit: pick("Subsidized Credit / Loan", "रियायती ऋण / क्रेडिट", "ভর্তুকিযুক্ত ঋণ / ক্রেডিট"),
    health_cover: pick("Cashless Health Cover", "कैशलेस स्वास्थ्य बीमा", "নগদবিহীন স্বাস্থ্য সুরক্ষা"),
    housing_subsidy: pick("Housing Grant / Subsidy", "आवास अनुदान / सब्सिडी", "আবাসন অনুদান / ভর্তুকি"),
    skill_training: pick("Skill Training & Livelihood", "कौशल प्रशिक्षण एवं आजीविका", "দক্ষতা প্রশিক্ষণ ও জীবিকা"),
    assistive_aid: pick("Assistive Devices & PwD Aid", "सहायक उपकरण एवं दिव्यांग सहायता", "সহায়ক সরঞ্জাম ও প্রতিবন্ধী সহায়তা"),
  };

  return {
    keys: ordered,
    primaryLabel:
      labelMap[ordered[0]] || pick("Citizen Benefit", "नागरिक लाभ", "নাগরিক সুবিধা"),
  };
}

export interface ApplicationAvailabilityInfo {
  verifiedOpen: boolean;
  label: string;
  detail: string;
  tone: "verified_open" | "reference_only" | "upcoming" | "closed" | "unverified";
}

export function getApplicationAvailability(
  scheme: Scheme,
  lang: SupportedLanguage = "en"
): ApplicationAvailabilityInfo {
  const pick = (en: string, hi: string, bn: string) =>
    lang === "hi" ? hi : lang === "bn" ? bn : en;
  const locScheme = localizeScheme(scheme, lang);
  const openingLower = (scheme.opening_date || "").toLowerCase();
  const deadlineLower = (scheme.deadline || "").toLowerCase();
  const datesMissing =
    (!openingLower || openingLower.includes("unavailable") || openingLower.includes("pending")) &&
    (!deadlineLower || deadlineLower.includes("unavailable") || deadlineLower.includes("pending"));

  if (scheme.status === "closed") {
    return {
      verifiedOpen: false,
      label: pick("Applications Closed", "आवेदन बंद", "আবেদন বন্ধ"),
      detail:
        locScheme.deadline ||
        pick(
          "No longer accepting applications",
          "अब आवेदन स्वीकार नहीं किए जा रहे",
          "আর আবেদন গ্রহণ করা হচ্ছে না"
        ),
      tone: "closed",
    };
  }

  if (scheme.status === "upcoming") {
    return {
      verifiedOpen: false,
      label: pick("Upcoming Window", "आगामी आवेदन अवधि", "আসন্ন আবেদন সময়সীমা"),
      detail:
        locScheme.opening_date ||
        pick(
          "Check official portal for opening date",
          "खुलने की तिथि हेतु आधिकारिक पोर्टल देखें",
          "শুরুর তারিখের জন্য সরকারি পোর্টাল দেখুন"
        ),
      tone: "upcoming",
    };
  }

  if (
    scheme.verification_status === "unverified" ||
    scheme.verification_status === "needs_review" ||
    scheme.status === "under_review" ||
    datesMissing
  ) {
    return {
      verifiedOpen: false,
      label: pick(
        "Availability unverified — confirm with official office",
        "उपलब्धता असत्यापित — कार्यालय से पुष्टि करें",
        "উপলব্ধতা যাচাই হয়নি — সরকারি দপ্তরে নিশ্চিত করুন"
      ),
      detail:
        locScheme.deadline && !deadlineLower.includes("unavailable")
          ? pick(
              `Recorded note: ${locScheme.deadline}`,
              `दर्ज टिप्पणी: ${locScheme.deadline}`,
              `নথিভুক্ত তথ্য: ${locScheme.deadline}`
            )
          : pick(
              "Opening and closing dates pending verification",
              "खुलने और अंतिम तिथियों का सत्यापन लंबित",
              "শুরু ও শেষের তারিখ যাচাই অপেক্ষমাণ"
            ),
      tone: "unverified",
    };
  }

  if (
    scheme.verification_status === "verified_official" &&
    !scheme.is_demonstration_data &&
    scheme.status === "active"
  ) {
    return {
      verifiedOpen: true,
      label: pick(
        "Verified Application Window",
        "सत्यापित आवेदन अवधि",
        "যাচাইকৃত আবেদন সময়সীমা"
      ),
      detail:
        locScheme.deadline && !deadlineLower.includes("unavailable")
          ? pick(
              `Deadline: ${locScheme.deadline}`,
              `अंतिम तिथि: ${locScheme.deadline}`,
              `শেষ তারিখ: ${locScheme.deadline}`
            )
          : pick(
              `Opened: ${locScheme.opening_date}`,
              `प्रारंभ: ${locScheme.opening_date}`,
              `শুরু হয়েছে: ${locScheme.opening_date}`
            ),
      tone: "verified_open",
    };
  }

  return {
    verifiedOpen: false,
    label: pick(
      "Confirm live window on official portal",
      "आधिकारिक पोर्टल पर लाइव स्थिति जांचें",
      "সরকারি পোর্টালে লাইভ অবস্থা যাচাই করুন"
    ),
    detail:
      locScheme.deadline && !deadlineLower.includes("unavailable")
        ? pick(
            `Reference cycle: ${locScheme.deadline}`,
            `संदर्भ चक्र: ${locScheme.deadline}`,
            `রেফারেন্স চক্র: ${locScheme.deadline}`
          )
        : pick(
            `Reference cycle: ${locScheme.opening_date}`,
            `संदर्भ चक्र: ${locScheme.opening_date}`,
            `রেফারেন্স চক্র: ${locScheme.opening_date}`
          ),
    tone: "reference_only",
  };
}

export function getVerificationDisplay(
  scheme: Scheme,
  lang: SupportedLanguage = "en"
): {
  label: string;
  tone: "verified" | "demo" | "review" | "unverified";
} {
  const pick = (en: string, hi: string, bn: string) =>
    lang === "hi" ? hi : lang === "bn" ? bn : en;
  if (scheme.verification_status === "verified_official" && !scheme.is_demonstration_data) {
    return {
      label: pick("Verified Official", "सत्यापित आधिकारिक", "যাচাইকৃত সরকারি"),
      tone: "verified",
    };
  }
  if (scheme.verification_status === "unverified") {
    return {
      label: pick(
        "Unverified — Confirm Locally",
        "असत्यापित — स्थानीय जांच आवश्यक",
        "অযাচাইকৃত — স্থানীয়ভাবে নিশ্চিত করুন"
      ),
      tone: "unverified",
    };
  }
  if (scheme.verification_status === "needs_review") {
    return {
      label: pick("Needs Review", "समीक्षा आवश्यक", "পর্যালোচনা প্রয়োজন"),
      tone: "review",
    };
  }
  return {
    label: pick("Demonstration Sample", "प्रदर्शन नमूना", "নমুনা তথ্য"),
    tone: "demo",
  };
}

// ---------- TYPO-TOLERANT SEARCH & SCORING ----------

const SPELLING_ALIASES: Array<[RegExp, string]> = [
  [/yojna/g, "yojana"],
  [/prakalp\b|porcolpo|prokolpo|prakalpo|prakolpo/g, "prakalpa"],
  [/bhandaar/g, "bhandar"],
  [/laxmi/g, "lakshmi"],
  [/arnopurna|arnapurna|onno?purna/g, "annapurna"],
  [/yubasathi|yuvasathi|jubasathi|jubosathi/g, "yuva sathi"],
  [/\b(yuba|juba|jubo)\b/g, "yuva"],
  [/swastha/g, "swasthya"],
  [/ayushmaan/g, "ayushman"],
  [/scholarshp/g, "scholarship"],
  [/scolarship/g, "scholarship"],
  [/kolkatta/g, "kolkata"],
  [/calcutta/g, "kolkata"],
];

function normalizeSearchText(input: string): string {
  let out = input
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  for (const [pattern, replacement] of SPELLING_ALIASES) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (Math.abs(m - n) > 2) return 3;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + cost);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

export interface SearchMatchResult {
  matched: boolean;
  score: number;
  fuzzyOnly: boolean;
}

export function evaluateSchemeSearch(
  scheme: Scheme,
  rawQuery: string
): SearchMatchResult {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return { matched: true, score: 0, fuzzyOnly: false };
  }

  const qNorm = normalizeSearchText(trimmed);
  const rawLower = trimmed.toLowerCase();
  if (!qNorm) {
    return { matched: true, score: 0, fuzzyOnly: false };
  }

  const cat = CATEGORY_MAP[scheme.category];
  const benefitInfo = deriveBenefitTypes(scheme);
  const hiScheme = localizeScheme(scheme, "hi");
  const hiBenefitInfo = deriveBenefitTypes(scheme, "hi");
  const hiCatTitle = cat ? localizeOption("categoryTitle", cat.slug, "hi") : "";
  const hiCatShort = cat ? localizeOption("categoryShort", cat.slug, "hi") : "";
  const hiState = localizeStateName(scheme.state_coverage, "hi");
  const bnScheme = localizeScheme(scheme, "bn");
  const bnBenefitInfo = deriveBenefitTypes(scheme, "bn");
  const bnCatTitle = cat ? localizeOption("categoryTitle", cat.slug, "bn") : "";
  const bnCatShort = cat ? localizeOption("categoryShort", cat.slug, "bn") : "";
  const bnState = localizeStateName(scheme.state_coverage, "bn");

  const nameLower = normalizeSearchText(`${scheme.name} ${hiScheme.name} ${bnScheme.name}`);
  const deptLower = normalizeSearchText(`${scheme.department} ${hiScheme.department} ${bnScheme.department}`);
  const audienceLower = normalizeSearchText(
    `${scheme.target_beneficiaries.join(" ")} ${hiScheme.target_beneficiaries.join(" ")} ${bnScheme.target_beneficiaries.join(" ")}`
  );
  const benefitLower = normalizeSearchText(
    `${scheme.financial_assistance} ${hiScheme.financial_assistance} ${bnScheme.financial_assistance} ${benefitInfo.primaryLabel} ${hiBenefitInfo.primaryLabel} ${bnBenefitInfo.primaryLabel} ${scheme.benefits.join(" ")} ${hiScheme.benefits.join(" ")} ${bnScheme.benefits.join(" ")}`
  );
  const locationLower = normalizeSearchText(
    `${scheme.state_coverage} ${hiState} ${bnState} ${scheme.district_coverage} ${hiScheme.district_coverage} ${bnScheme.district_coverage}`
  );
  const keywordLower = normalizeSearchText(
    `${scheme.description} ${hiScheme.description} ${bnScheme.description} ${scheme.scheme_id} ${cat?.title || ""} ${cat?.shortTitle || ""} ${hiCatTitle} ${hiCatShort} ${bnCatTitle} ${bnCatShort} ${scheme.other_eligibility.join(" ")} ${hiScheme.other_eligibility.join(" ")} ${bnScheme.other_eligibility.join(" ")}`
  );

  let exactScore = 0;

  if (
    nameLower.includes(qNorm) ||
    scheme.name.toLowerCase().includes(rawLower) ||
    hiScheme.name.toLowerCase().includes(rawLower) ||
    bnScheme.name.toLowerCase().includes(rawLower)
  ) {
    exactScore += 140;
  }
  if (deptLower.includes(qNorm)) exactScore += 95;
  if (audienceLower.includes(qNorm)) exactScore += 90;
  if (benefitLower.includes(qNorm)) exactScore += 85;
  if (locationLower.includes(qNorm)) exactScore += 80;
  if (keywordLower.includes(qNorm)) exactScore += 60;

  if (exactScore > 0) {
    return { matched: true, score: exactScore, fuzzyOnly: false };
  }

  // Token-based + typo-tolerant evaluation
  const queryTokens = qNorm.split(" ").filter((t) => t.length >= 2);
  if (queryTokens.length === 0) {
    return { matched: true, score: 0, fuzzyOnly: false };
  }

  const combinedText = `${nameLower} ${deptLower} ${audienceLower} ${benefitLower} ${locationLower} ${keywordLower}`;
  const catalogWords = Array.from(
    new Set(combinedText.split(" ").filter((w) => w.length >= 2))
  );

  let matchedTokens = 0;
  let usedFuzzy = false;
  let tokenScore = 0;

  for (const qt of queryTokens) {
    if (combinedText.includes(qt)) {
      matchedTokens++;
      tokenScore += nameLower.includes(qt) ? 55 : 30;
      continue;
    }

    if (qt.length >= 3) {
      const maxEdits = qt.length >= 7 ? 2 : 1;
      let bestDist = 99;
      for (const cw of catalogWords) {
        if (Math.abs(cw.length - qt.length) > maxEdits) continue;
        // Also support prefix match for >=4 char partial words
        if (cw.startsWith(qt) && qt.length >= 4) {
          bestDist = 0;
          break;
        }
        const dist = damerauLevenshtein(qt, cw);
        if (dist <= maxEdits && dist < bestDist) {
          bestDist = dist;
          if (dist === 1) break;
        }
      }
      if (bestDist <= maxEdits) {
        matchedTokens++;
        usedFuzzy = true;
        tokenScore += bestDist === 0 ? 35 : 22;
      }
    }
  }

  if (matchedTokens === queryTokens.length) {
    return {
      matched: true,
      score: tokenScore,
      fuzzyOnly: usedFuzzy,
    };
  }

  // Allow partial multi-word match when >= 2 tokens matched and at least half of tokens matched
  if (queryTokens.length >= 3 && matchedTokens >= Math.ceil(queryTokens.length * 0.66)) {
    return {
      matched: true,
      score: Math.max(10, tokenScore - 15),
      fuzzyOnly: usedFuzzy,
    };
  }

  return { matched: false, score: 0, fuzzyOnly: false };
}

export interface SearchSuggestionItem {
  id: string;
  kind: "Scheme" | "Department" | "Benefit" | "Audience" | "Location";
  label: string;
  sublabel: string;
  queryValue: string;
  slug?: string;
}

const DEFAULT_POPULAR_SUGGESTIONS: SearchSuggestionItem[] = [
  {
    id: "pop-scholarship",
    kind: "Benefit",
    label: "Scholarship & student support",
    sublabel: "Filter by academic grants & student credit",
    queryValue: "Scholarship",
  },
  {
    id: "pop-farmers",
    kind: "Audience",
    label: "Farmers & agriculture",
    sublabel: "Krishak Bandhu, PM-KISAN & crop support",
    queryValue: "Farmer",
  },
  {
    id: "pop-health",
    kind: "Benefit",
    label: "Cashless health insurance",
    sublabel: "Swasthya Sathi & Ayushman Bharat",
    queryValue: "Health",
  },
  {
    id: "pop-wb",
    kind: "Location",
    label: "West Bengal schemes",
    sublabel: "State & Kolkata / Howrah programs",
    queryValue: "West Bengal",
  },
  {
    id: "pop-women",
    kind: "Audience",
    label: "Women & girl child welfare",
    sublabel: "Kanyashree, Annapurna Bhandar & Rupashree",
    queryValue: "Women",
  },
];

const DEFAULT_POPULAR_SUGGESTIONS_HI: SearchSuggestionItem[] = [
  {
    id: "pop-scholarship",
    kind: "Benefit",
    label: "छात्रवृत्ति एवं छात्र सहायता",
    sublabel: "शैक्षिक अनुदान और छात्र क्रेडिट योजनाएं देखें",
    queryValue: "छात्रवृत्ति",
  },
  {
    id: "pop-farmers",
    kind: "Audience",
    label: "किसान एवं कृषि सहायता",
    sublabel: "कृषक बंधु, पीएम-किसान और फसल सहायता",
    queryValue: "किसान",
  },
  {
    id: "pop-health",
    kind: "Benefit",
    label: "कैशलेस स्वास्थ्य बीमा",
    sublabel: "स्वास्थ्य साथी और आयुष्मान भारत",
    queryValue: "स्वास्थ्य",
  },
  {
    id: "pop-wb",
    kind: "Location",
    label: "पश्चिम बंगाल योजनाएं",
    sublabel: "राज्य एवं कोलकाता / हावड़ा योजनाएं",
    queryValue: "West Bengal",
  },
  {
    id: "pop-women",
    kind: "Audience",
    label: "महिला एवं बालिका कल्याण",
    sublabel: "कन्याश्री, अन्नपूर्णा भंडार और रूपश्री",
    queryValue: "महिला",
  },
];

const DEFAULT_POPULAR_SUGGESTIONS_BN: SearchSuggestionItem[] = [
  {
    id: "pop-scholarship",
    kind: "Benefit",
    label: "বৃত্তি ও শিক্ষার্থী সহায়তা",
    sublabel: "শিক্ষা অনুদান ও স্টুডেন্ট ক্রেডিট ফিল্টার করুন",
    queryValue: "Scholarship",
  },
  {
    id: "pop-farmers",
    kind: "Audience",
    label: "কৃষক ও কৃষি সহায়তা",
    sublabel: "কৃষক বন্ধু, PM-KISAN ও ফসল সহায়তা",
    queryValue: "Farmer",
  },
  {
    id: "pop-health",
    kind: "Benefit",
    label: "ক্যাশলেস স্বাস্থ্য বীমা",
    sublabel: "স্বাস্থ্য সাথী ও আয়ুষ্মান ভারত",
    queryValue: "Health",
  },
  {
    id: "pop-wb",
    kind: "Location",
    label: "পশ্চিমবঙ্গের প্রকল্পসমূহ",
    sublabel: "রাজ্য ও কলকাতা / হাওড়া প্রকল্প",
    queryValue: "West Bengal",
  },
  {
    id: "pop-women",
    kind: "Audience",
    label: "নারী ও কন্যাশিশু কল্যাণ",
    sublabel: "কন্যাশ্রী, অন্নপূর্ণা ভাণ্ডার ও রূপশ্রী",
    queryValue: "Women",
  },
];

export function buildSearchSuggestions(
  schemes: Scheme[],
  rawQuery: string,
  limit = 7,
  lang: SupportedLanguage = "en",
  profileGender?: string | null
): SearchSuggestionItem[] {
  const q = rawQuery.trim();
  const normalizedProfileGender = (profileGender || "").trim().toLowerCase();
  if (!q) {
    const popList =
      lang === "hi"
        ? DEFAULT_POPULAR_SUGGESTIONS_HI
        : lang === "bn"
        ? DEFAULT_POPULAR_SUGGESTIONS_BN
        : DEFAULT_POPULAR_SUGGESTIONS;
    const filteredPop =
      normalizedProfileGender === "male"
        ? popList.filter((item) => item.id !== "pop-women")
        : popList;
    return filteredPop.slice(0, limit);
  }

  const candidateSchemes = schemes.filter((s) =>
    isSchemeCompatibleWithProfileGender(s, profileGender, q)
  );

  const results: Array<{ item: SearchSuggestionItem; score: number }> = [];
  const seenLabels = new Set<string>();

  // 1. Matching schemes
  for (const s of candidateSchemes) {
    const m = evaluateSchemeSearch(s, q);
    if (m.matched) {
      const key = `scheme:${s.scheme_id}`;
      if (!seenLabels.has(key)) {
        seenLabels.add(key);
        const loc = localizeScheme(s, lang);
        results.push({
          score: m.score + 20,
          item: {
            id: key,
            kind: "Scheme",
            label: loc.name,
            sublabel: `${loc.department} · ${localizeStateName(s.state_coverage, lang)}`,
            queryValue: loc.name,
            slug: s.slug,
          },
        });
      }
    }
  }

  // 2. Departments
  const qNorm = normalizeSearchText(q);
  for (const s of candidateSchemes) {
    const loc = localizeScheme(s, lang);
    if (
      normalizeSearchText(s.department).includes(qNorm) ||
      normalizeSearchText(loc.department).includes(qNorm)
    ) {
      const key = `dept:${s.department}`;
      if (!seenLabels.has(key)) {
        seenLabels.add(key);
        results.push({
          score: 75,
          item: {
            id: key,
            kind: "Department",
            label: loc.department,
            sublabel:
              lang === "hi"
                ? "सरकारी विभाग से खोजें"
                : lang === "bn"
                ? "সরকারি দপ্তর অনুযায়ী খুঁজুন"
                : "Search by government department",
            queryValue: loc.department,
          },
        });
      }
    }
  }

  // 3. Locations (States & Districts)
  for (const st of INDIAN_STATES_AND_UTS) {
    const hiStName = localizeStateName(st.name, "hi");
    const bnStName = localizeStateName(st.name, "bn");
    if (
      normalizeSearchText(st.name).includes(qNorm) ||
      normalizeSearchText(hiStName).includes(qNorm) ||
      normalizeSearchText(bnStName).includes(qNorm)
    ) {
      const key = `loc:${st.name}`;
      if (!seenLabels.has(key)) {
        seenLabels.add(key);
        const dispSt = localizeStateName(st.name, lang);
        results.push({
          score: 70,
          item: {
            id: key,
            kind: "Location",
            label: dispSt,
            sublabel:
              lang === "hi"
                ? "राज्य / केंद्र शासित प्रदेश योजनाएं"
                : lang === "bn"
                ? "রাজ্য / কেন্দ্রশাসিত অঞ্চল ভিত্তিক প্রকল্প"
                : "State / UT scheme coverage",
            queryValue: st.name,
          },
        });
      }
    }
    for (const dist of st.districts) {
      const hiDist = localizeDistrictName(dist, "hi");
      const bnDist = localizeDistrictName(dist, "bn");
      if (
        normalizeSearchText(dist).includes(qNorm) ||
        normalizeSearchText(hiDist).includes(qNorm) ||
        normalizeSearchText(bnDist).includes(qNorm)
      ) {
        const key = `dist:${dist}`;
        if (!seenLabels.has(key)) {
          seenLabels.add(key);
          const dispDist = localizeDistrictName(dist, lang);
          const dispSt = localizeStateName(st.name, lang);
          results.push({
            score: 68,
            item: {
              id: key,
              kind: "Location",
              label: `${dispDist} (${dispSt})`,
              sublabel:
                lang === "hi"
                  ? "जिला कवरेज खोजें"
                  : lang === "bn"
                  ? "জেলা ভিত্তিক প্রকল্প খুঁজুন"
                  : "Search district coverage",
              queryValue: dist,
            },
          });
        }
      }
    }
  }

  // 4. Target audiences
  for (const s of candidateSchemes) {
    const loc = localizeScheme(s, lang);
    s.target_beneficiaries.forEach((aud, idx) => {
      const locAud = loc.target_beneficiaries[idx] || aud;
      if (
        normalizeSearchText(aud).includes(qNorm) ||
        normalizeSearchText(locAud).includes(qNorm)
      ) {
        const key = `aud:${aud}`;
        if (!seenLabels.has(key)) {
          seenLabels.add(key);
          results.push({
            score: 65,
            item: {
              id: key,
              kind: "Audience",
              label: locAud,
              sublabel:
                lang === "hi"
                  ? "लक्षित लाभार्थी समूह"
                  : lang === "bn"
                  ? "লক্ষ্যভুক্ত উপভোক্তা গোষ্ঠী"
                  : "Target beneficiary group",
              queryValue: locAud,
            },
          });
        }
      }
    });
  }

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.item);
}

// ---------- UNIFIED MULTI-FILTER + SORT PIPELINE ----------

export interface ExplorerFilterState {
  q: string;
  level: string;
  state: string;
  district: string;
  ageGroup: AgeGroupFilter;
  age: string;
  gender: string;
  occupation: string;
  education: string;
  incomeBracket: IncomeBracketFilter;
  maxIncome: string;
  socialCategory: string;
  benefitType: BenefitTypeFilter;
  status: string;
  category: string;
  verification: string;
  sort: SortOption;
}

function matchesDistrictCoverage(scheme: Scheme, district: string): boolean {
  if (!district || district === "All") return true;
  const distCov = scheme.district_coverage.toLowerCase();
  const distLower = district.toLowerCase();

  if (distCov.includes(distLower)) return true;
  if (distCov.startsWith("all districts") || distCov.startsWith("all participating")) {
    return true;
  }
  // State-wide all-district coverage (e.g., "All 23 Districts of West Bengal")
  if (distCov.includes("all ") && distCov.includes("districts")) {
    const stObj = INDIAN_STATES_AND_UTS.find(
      (s) => s.name.toLowerCase() === scheme.state_coverage.toLowerCase()
    );
    if (stObj && stObj.districts.some((d) => d.toLowerCase() === distLower)) {
      return true;
    }
  }
  return false;
}

function matchesEducationFilter(scheme: Scheme, education: string): boolean {
  if (!education || education === "All") return true;
  const req = scheme.education_requirement.toLowerCase();
  if (req === "any") return true;

  const edu = education.toLowerCase();
  if (edu.includes("no formal") || edu.includes("primary")) {
    return req.includes("any") || req.includes("primary");
  }
  if (edu.includes("middle") || edu.includes("secondary (class 6-10)")) {
    return (
      req.includes("class viii") ||
      req.includes("class 10") ||
      req.includes("secondary") ||
      req.includes("10")
    );
  }
  if (edu.includes("higher secondary")) {
    return (
      req.includes("higher secondary") ||
      req.includes("class 11") ||
      req.includes("class viii–xii") ||
      req.includes("class 10 onwards") ||
      req.includes("12")
    );
  }
  if (edu.includes("iti") || edu.includes("diploma")) {
    return (
      req.includes("iti") ||
      req.includes("diploma") ||
      req.includes("vocational") ||
      req.includes("polytechnic") ||
      req.includes("class 10 onwards")
    );
  }
  if (edu.includes("undergraduate")) {
    return (
      req.includes("ug") ||
      req.includes("undergraduate") ||
      req.includes("college") ||
      req.includes("class 10 onwards")
    );
  }
  if (edu.includes("postgraduate") || edu.includes("doctoral")) {
    return (
      req.includes("pg") ||
      req.includes("postgraduate") ||
      req.includes("phd") ||
      req.includes("college") ||
      req.includes("class 10 onwards")
    );
  }
  return req.includes(edu.split(" ")[0]);
}

function matchesSocialCategoryFilter(scheme: Scheme, socialCat: string): boolean {
  if (!socialCat || socialCat === "All") return true;
  const req = scheme.social_category_requirement.toLowerCase();
  const dis = scheme.disability_requirement.toLowerCase();
  const incText = scheme.income_requirement_text.toLowerCase();
  const chosen = socialCat.toLowerCase();

  if (chosen === "pwd") {
    return (
      scheme.category === "disability" ||
      dis.includes("disability") ||
      dis.includes("40%") ||
      req.includes("pwd") ||
      req.startsWith("all")
    );
  }

  if (req.startsWith("all")) return true;
  return req.includes(chosen) || incText.includes(chosen);
}

function computeSocialCategoryBoost(scheme: Scheme, socialCat: string): number {
  if (!socialCat || socialCat === "All") return 0;
  const req = scheme.social_category_requirement.toLowerCase();
  const dis = scheme.disability_requirement.toLowerCase();
  const chosen = socialCat.toLowerCase();

  if (chosen === "pwd") {
    if (scheme.category === "disability") return 60;
    if (dis.includes("40%") || req.includes("pwd")) return 35;
    return 0;
  }
  if (req.includes(chosen)) return 45;
  return 0;
}

function deadlineSortRank(scheme: Scheme): number {
  if (scheme.status === "closed") return 9999;
  const dl = (scheme.deadline || "").toLowerCase();
  if (!dl || dl.includes("unavailable") || dl.includes("pending")) return 8000;
  if (dl.includes("30 days") || dl.includes("before marriage")) return 100;
  if (dl.includes("seasonal") || dl.includes("batch") || dl.includes("academic")) {
    return 250;
  }
  if (dl.includes("ongoing")) return 500;
  return 200;
}

export interface FilteredExplorerResult {
  schemes: Scheme[];
  usedFuzzyFallback: boolean;
  fuzzyMatchCount: number;
}

export function filterAndSortSchemes(
  schemes: Scheme[],
  filters: ExplorerFilterState
): FilteredExplorerResult {
  const ageGroupCfg = AGE_GROUP_OPTIONS.find((a) => a.value === filters.ageGroup);
  const incomeBracketCfg = INCOME_BRACKET_OPTIONS.find(
    (i) => i.value === filters.incomeBracket
  );
  const exactAge =
    filters.age.trim() !== "" && !Number.isNaN(Number(filters.age))
      ? Number(filters.age)
      : null;
  const exactIncome =
    filters.maxIncome.trim() !== "" && !Number.isNaN(Number(filters.maxIncome))
      ? Number(filters.maxIncome)
      : incomeBracketCfg?.ceilingInr ?? null;

  let fuzzyMatchCount = 0;

  const scored: Array<{ scheme: Scheme; relevance: number; fuzzyOnly: boolean }> =
    [];

  for (const s of schemes) {
    // 1. Search Query
    const searchMatch = evaluateSchemeSearch(s, filters.q);
    if (!searchMatch.matched) continue;
    if (searchMatch.fuzzyOnly) fuzzyMatchCount++;

    // 2. Government Level
    if (filters.level !== "All" && s.government_level !== filters.level) {
      continue;
    }

    // 3. State
    if (
      filters.state !== "All" &&
      s.state_coverage !== "All India" &&
      s.state_coverage.toLowerCase() !== filters.state.toLowerCase()
    ) {
      continue;
    }

    // 4. District
    if (filters.district !== "All" && !matchesDistrictCoverage(s, filters.district)) {
      continue;
    }

    // 5. Scheme Category
    if (filters.category !== "All" && s.category !== filters.category) {
      continue;
    }

    // 6. Gender Eligibility
    if (
      filters.gender !== "All" &&
      s.gender_requirement !== "Any" &&
      s.gender_requirement.toLowerCase() !== filters.gender.toLowerCase()
    ) {
      continue;
    }

    // 7. Occupation
    if (filters.occupation !== "All") {
      const req = s.occupation_requirement.toLowerCase();
      const occ = filters.occupation.toLowerCase();
      if (
        req !== "any" &&
        !req.startsWith("any (") &&
        !req.includes(occ) &&
        !occ.includes(req)
      ) {
        continue;
      }
    }

    // 8. Education Level
    if (!matchesEducationFilter(s, filters.education)) {
      continue;
    }

    // 9. Age Group & Exact Age
    if (ageGroupCfg && ageGroupCfg.min !== null && ageGroupCfg.max !== null) {
      const sMin = s.min_age ?? 0;
      const sMax = s.max_age ?? 120;
      if (sMax < ageGroupCfg.min || sMin > ageGroupCfg.max) {
        continue;
      }
    }
    if (exactAge !== null) {
      if (s.min_age !== null && exactAge < s.min_age) continue;
      if (s.max_age !== null && exactAge > s.max_age) continue;
    }

    // 10. Annual Family Income
    if (exactIncome !== null) {
      if (s.income_limit_inr !== null && exactIncome > s.income_limit_inr) {
        continue;
      }
    }

    // 11. Social Category
    if (!matchesSocialCategoryFilter(s, filters.socialCategory)) {
      continue;
    }

    // 12. Benefit Type
    if (filters.benefitType !== "All") {
      const bTypes = deriveBenefitTypes(s).keys;
      if (!bTypes.includes(filters.benefitType)) {
        continue;
      }
    }

    // 13. Application Status
    if (filters.status !== "All") {
      if (filters.status === "verified_open") {
        const avail = getApplicationAvailability(s);
        if (!avail.verifiedOpen) continue;
      } else if (s.status !== filters.status) {
        continue;
      }
    }

    // 14. Verification Status
    if (
      filters.verification !== "All" &&
      s.verification_status !== filters.verification
    ) {
      continue;
    }

    const verificationBoost =
      s.verification_status === "verified_official" && !s.is_demonstration_data
        ? 30
        : s.verification_status === "demo_sample"
        ? 15
        : 0;
    const socialBoost = computeSocialCategoryBoost(s, filters.socialCategory);

    scored.push({
      scheme: s,
      relevance: searchMatch.score + verificationBoost + socialBoost,
      fuzzyOnly: searchMatch.fuzzyOnly,
    });
  }

  scored.sort((a, b) => {
    switch (filters.sort) {
      case "alphabetical":
        return a.scheme.name.localeCompare(b.scheme.name);
      case "recently_verified": {
        const da = a.scheme.last_verified_date || "0000-00-00";
        const db = b.scheme.last_verified_date || "0000-00-00";
        if (db !== da) return db.localeCompare(da);
        return a.scheme.name.localeCompare(b.scheme.name);
      }
      case "deadline": {
        const ra = deadlineSortRank(a.scheme);
        const rb = deadlineSortRank(b.scheme);
        if (ra !== rb) return ra - rb;
        return a.scheme.name.localeCompare(b.scheme.name);
      }
      case "newly_added": {
        const ca = a.scheme.created_at || "";
        const cb = b.scheme.created_at || "";
        if (cb !== ca) return cb.localeCompare(ca);
        return a.scheme.name.localeCompare(b.scheme.name);
      }
      case "most_relevant":
      default: {
        if (b.relevance !== a.relevance) return b.relevance - a.relevance;
        return a.scheme.name.localeCompare(b.scheme.name);
      }
    }
  });

  const usedFuzzyFallback =
    Boolean(filters.q.trim()) &&
    scored.length > 0 &&
    scored.every((item) => item.fuzzyOnly);

  return {
    schemes: scored.map((x) => x.scheme),
    usedFuzzyFallback,
    fuzzyMatchCount,
  };
}
