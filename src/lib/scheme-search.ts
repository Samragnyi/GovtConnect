import { CATEGORY_MAP } from "@/lib/constants/categories";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/geography";
import type { Scheme } from "@/lib/types";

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

export function deriveBenefitTypes(scheme: Scheme): {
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
  if (
    scheme.category === "employment-skills" ||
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

  const ordered = Array.from(keys);
  const labelMap: Record<BenefitTypeFilter, string> = {
    All: "General Benefit",
    cash_transfer: "Direct Cash / Pension",
    scholarship: "Scholarship / Academic Aid",
    loan_credit: "Subsidized Credit / Loan",
    health_cover: "Cashless Health Cover",
    housing_subsidy: "Housing Grant / Subsidy",
    skill_training: "Skill Training & Livelihood",
    assistive_aid: "Assistive Devices & PwD Aid",
  };

  return {
    keys: ordered,
    primaryLabel: labelMap[ordered[0]] || "Citizen Benefit",
  };
}

export interface ApplicationAvailabilityInfo {
  verifiedOpen: boolean;
  label: string;
  detail: string;
  tone: "verified_open" | "reference_only" | "upcoming" | "closed" | "unverified";
}

export function getApplicationAvailability(
  scheme: Scheme
): ApplicationAvailabilityInfo {
  const openingLower = (scheme.opening_date || "").toLowerCase();
  const deadlineLower = (scheme.deadline || "").toLowerCase();
  const datesMissing =
    (!openingLower || openingLower.includes("unavailable") || openingLower.includes("pending")) &&
    (!deadlineLower || deadlineLower.includes("unavailable") || deadlineLower.includes("pending"));

  if (scheme.status === "closed") {
    return {
      verifiedOpen: false,
      label: "Applications Closed",
      detail: scheme.deadline || "No longer accepting applications",
      tone: "closed",
    };
  }

  if (scheme.status === "upcoming") {
    return {
      verifiedOpen: false,
      label: "Upcoming Window",
      detail: scheme.opening_date || "Check official portal for opening date",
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
      label: "Availability unverified — confirm with official office",
      detail:
        scheme.deadline && !deadlineLower.includes("unavailable")
          ? `Recorded note: ${scheme.deadline}`
          : "Opening and closing dates pending verification",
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
      label: "Verified Application Window",
      detail:
        scheme.deadline && !deadlineLower.includes("unavailable")
          ? `Deadline: ${scheme.deadline}`
          : `Opened: ${scheme.opening_date}`,
      tone: "verified_open",
    };
  }

  // Demonstration sample or unconfirmed live status: never assert "Currently Open"
  return {
    verifiedOpen: false,
    label: "Confirm live window on official portal",
    detail:
      scheme.deadline && !deadlineLower.includes("unavailable")
        ? `Reference cycle: ${scheme.deadline}`
        : `Reference cycle: ${scheme.opening_date}`,
    tone: "reference_only",
  };
}

export function getVerificationDisplay(scheme: Scheme): {
  label: string;
  tone: "verified" | "demo" | "review" | "unverified";
} {
  if (scheme.verification_status === "verified_official" && !scheme.is_demonstration_data) {
    return { label: "Verified Official", tone: "verified" };
  }
  if (scheme.verification_status === "unverified") {
    return { label: "Unverified — Confirm Locally", tone: "unverified" };
  }
  if (scheme.verification_status === "needs_review") {
    return { label: "Needs Review", tone: "review" };
  }
  return { label: "Demonstration Sample", tone: "demo" };
}

// ---------- TYPO-TOLERANT SEARCH & SCORING ----------

const SPELLING_ALIASES: Array<[RegExp, string]> = [
  [/yojna/g, "yojana"],
  [/prakalp\b/g, "prakalpa"],
  [/bhandaar/g, "bhandar"],
  [/laxmi/g, "lakshmi"],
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
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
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

  const nameLower = normalizeSearchText(scheme.name);
  const deptLower = normalizeSearchText(scheme.department);
  const audienceLower = normalizeSearchText(scheme.target_beneficiaries.join(" "));
  const benefitLower = normalizeSearchText(
    `${scheme.financial_assistance} ${benefitInfo.primaryLabel} ${scheme.benefits.join(" ")}`
  );
  const locationLower = normalizeSearchText(
    `${scheme.state_coverage} ${scheme.district_coverage}`
  );
  const keywordLower = normalizeSearchText(
    `${scheme.description} ${scheme.scheme_id} ${cat?.title || ""} ${cat?.shortTitle || ""} ${scheme.other_eligibility.join(" ")}`
  );

  let exactScore = 0;

  if (nameLower.includes(qNorm) || scheme.name.toLowerCase().includes(rawLower)) {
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
    sublabel: "Kanyashree, Lakshmir Bhandar & Rupashree",
    queryValue: "Women",
  },
];

export function buildSearchSuggestions(
  schemes: Scheme[],
  rawQuery: string,
  limit = 7
): SearchSuggestionItem[] {
  const q = rawQuery.trim();
  if (!q) {
    return DEFAULT_POPULAR_SUGGESTIONS.slice(0, limit);
  }

  const results: Array<{ item: SearchSuggestionItem; score: number }> = [];
  const seenLabels = new Set<string>();

  // 1. Matching schemes
  for (const s of schemes) {
    const m = evaluateSchemeSearch(s, q);
    if (m.matched) {
      const key = `scheme:${s.scheme_id}`;
      if (!seenLabels.has(key)) {
        seenLabels.add(key);
        results.push({
          score: m.score + 20,
          item: {
            id: key,
            kind: "Scheme",
            label: s.name,
            sublabel: `${s.department} · ${s.state_coverage}`,
            queryValue: s.name,
            slug: s.slug,
          },
        });
      }
    }
  }

  // 2. Departments
  const depts = Array.from(new Set(schemes.map((s) => s.department)));
  const qNorm = normalizeSearchText(q);
  for (const dept of depts) {
    if (normalizeSearchText(dept).includes(qNorm)) {
      const key = `dept:${dept}`;
      if (!seenLabels.has(key)) {
        seenLabels.add(key);
        results.push({
          score: 75,
          item: {
            id: key,
            kind: "Department",
            label: dept,
            sublabel: "Search by government department",
            queryValue: dept,
          },
        });
      }
    }
  }

  // 3. Locations (States & Districts)
  for (const st of INDIAN_STATES_AND_UTS) {
    if (normalizeSearchText(st.name).includes(qNorm)) {
      const key = `loc:${st.name}`;
      if (!seenLabels.has(key)) {
        seenLabels.add(key);
        results.push({
          score: 70,
          item: {
            id: key,
            kind: "Location",
            label: st.name,
            sublabel: "State / UT scheme coverage",
            queryValue: st.name,
          },
        });
      }
    }
    for (const dist of st.districts) {
      if (normalizeSearchText(dist).includes(qNorm)) {
        const key = `dist:${dist}`;
        if (!seenLabels.has(key)) {
          seenLabels.add(key);
          results.push({
            score: 68,
            item: {
              id: key,
              kind: "Location",
              label: `${dist} (${st.name})`,
              sublabel: "Search district coverage",
              queryValue: dist,
            },
          });
        }
      }
    }
  }

  // 4. Target audiences
  const audiences = Array.from(
    new Set(schemes.flatMap((s) => s.target_beneficiaries))
  );
  for (const aud of audiences) {
    if (normalizeSearchText(aud).includes(qNorm)) {
      const key = `aud:${aud}`;
      if (!seenLabels.has(key)) {
        seenLabels.add(key);
        results.push({
          score: 65,
          item: {
            id: key,
            kind: "Audience",
            label: aud,
            sublabel: "Target beneficiary group",
            queryValue: aud,
          },
        });
      }
    }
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
