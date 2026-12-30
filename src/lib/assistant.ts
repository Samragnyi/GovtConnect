import { listSchemes, listServiceCenters } from "@/lib/db";
import { getGeminiClient } from "@/lib/genai";
import type { SupportedLanguage } from "@/lib/i18n";
import {
  localizeOption,
  localizeScheme,
  localizeServiceCenter,
  localizeStateName,
} from "@/lib/locales/helpers";
import { evaluateSchemeEligibility } from "@/lib/eligibility";
import {
  detectQueryGenderIntent,
  isSchemeCompatibleWithProfileGender,
} from "@/lib/scheme-search";
import type { EligibilityInput, Scheme, UserProfile } from "@/lib/types";

export interface AssistantMatchedScheme {
  scheme_id: string;
  slug: string;
  name: string;
  government_level: string;
  state_coverage: string;
  min_age: number | null;
  max_age: number | null;
  gender_requirement: string;
  income_requirement_text: string;
  financial_assistance: string;
  required_documents_preview: string[];
  verification_status: string;
  official_url: string | null;
}

export interface AssistantMatchedCenter {
  name: string;
  district: string;
  state: string;
  service_type: string;
  address: string;
  timings: string;
}

export interface AssistantReply {
  reply: string;
  reminder?: string;
  speechSummary: string;
  language: SupportedLanguage;
  safetyBlocked: boolean;
  matchedSchemes: AssistantMatchedScheme[];
  matchedCenters?: AssistantMatchedCenter[];
  sourceMode: "gemini_api" | "openai_api" | "local_verified_engine";
}

// Security guardrail: Detect sensitive credentials, OTPs, Aadhaar-like 12-digit numbers, or banking info
const SENSITIVE_PATTERNS: Array<{ regex: RegExp; reason: string }> = [
  {
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
    reason: "potential 12-digit Aadhaar number",
  },
  {
    regex: /\b(otp|one[\s-]?time[\s-]?password|mpin|cvv|atm\s*pin|netbanking\s*password|bank\s*password)\b/i,
    reason: "OTP, PIN, or banking password",
  },
  {
    regex: /\b(password\s*is|my\s*pin\s*is|account\s*number\s*[:=]?\s*\d{9,18}|ifsc\s*[:=]?)/i,
    reason: "account credentials or banking details",
  },
];

function detectSensitiveInput(text: string): string | null {
  for (const p of SENSITIVE_PATTERNS) {
    if (p.regex.test(text)) {
      return p.reason;
    }
  }
  return null;
}

export function cleanForSpeech(markdownText: string): string {
  return markdownText
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[`*_#>-]/g, " ")
    .replace(/•/g, ". ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
}

const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

function toBengaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

const ASSISTANT_STOP_WORDS = new Set([
  "what",
  "which",
  "who",
  "how",
  "are",
  "is",
  "am",
  "the",
  "for",
  "and",
  "or",
  "with",
  "can",
  "could",
  "would",
  "should",
  "you",
  "me",
  "my",
  "tell",
  "show",
  "give",
  "find",
  "list",
  "please",
  "about",
  "this",
  "that",
  "all",
  "any",
  "some",
  "from",
  "into",
  "scheme",
  "schemes",
  "yojana",
  "prakalpa",
  "eligible",
  "eligibility",
  "qualify",
  "apply",
  "get",
  "available",
  "check",
  "only",
  "also",
  "both",
  "too",
  "but",
  "not",
  "do",
  "does",
]);

function profileToEligibilityInput(profile: UserProfile): EligibilityInput {
  return {
    age: profile.age,
    gender: profile.gender || "",
    marital_status: profile.marital_status || "",
    state: profile.state || "",
    district: profile.district || "",
    residence_type: profile.residence_type || "",
    occupation: profile.occupation || "",
    education_level: profile.education_level || "",
    annual_income_range: profile.income_range || "",
    annual_income_inr: profile.annual_income_inr,
    income_category: profile.income_category || "",
    social_category: profile.social_category || "",
    has_disability: Boolean(profile.has_disability),
    disability_percentage: profile.disability_percentage,
    is_student: Boolean(profile.is_student),
    is_farmer: Boolean(profile.is_farmer),
    is_entrepreneur: Boolean(profile.is_entrepreneur),
  };
}

function isGeneralEligibilityQuery(query: string, meaningfulTokens: string[]): boolean {
  if (meaningfulTokens.length === 0) return true;
  return /(\b(eligible|eligibility|qualify|for\s+me|can\s+i\s+apply|can\s+i\s+get|what\s+schemes|which\s+schemes)\b|কোন\s*প্রকল্প|যোগ্য|আমার\s*জন্য|पात्र|योग्य|मेरे\s*लिए)/iu.test(
    query
  );
}

function pickBalancedSchemes(
  orderedSchemes: Scheme[],
  preferredSpecificGender: "Female" | "Male" | null,
  limit: number
): Scheme[] {
  if (!preferredSpecificGender || orderedSchemes.length <= limit) {
    return orderedSchemes.slice(0, limit);
  }

  const genderSpecific = orderedSchemes.filter(
    (s) => s.gender_requirement === preferredSpecificGender
  );
  const allGender = orderedSchemes.filter(
    (s) => s.gender_requirement === "Any"
  );

  if (genderSpecific.length === 0 || allGender.length === 0) {
    return orderedSchemes.slice(0, limit);
  }

  // Ensure both gender-specific schemes and all-gender schemes are represented
  const chosen: Scheme[] = [];
  const seen = new Set<string>();
  const targetSpecific = Math.min(genderSpecific.length, Math.max(2, Math.floor(limit / 2)));

  for (const s of genderSpecific.slice(0, targetSpecific)) {
    chosen.push(s);
    seen.add(s.scheme_id);
  }
  for (const s of allGender) {
    if (chosen.length >= limit) break;
    if (!seen.has(s.scheme_id)) {
      chosen.push(s);
      seen.add(s.scheme_id);
    }
  }
  for (const s of orderedSchemes) {
    if (chosen.length >= limit) break;
    if (!seen.has(s.scheme_id)) {
      chosen.push(s);
      seen.add(s.scheme_id);
    }
  }
  return chosen;
}

function findRelevantSchemes(query: string, profile?: UserProfile | null): Scheme[] {
  const all = listSchemes();
  const q = query.toLowerCase();
  const genderIntent = detectQueryGenderIntent(query);
  const candidatePool = all.filter((scheme) =>
    isSchemeCompatibleWithProfileGender(scheme, profile?.gender, query)
  );
  const pool = candidatePool.length > 0 ? candidatePool : all;
  const rawTokens = q
    .split(/[^a-z0-9\u0980-\u09ff\u0900-\u097f]+/)
    .filter((t) => t.length >= 2);
  const tokens = rawTokens.filter((t) => !ASSISTANT_STOP_WORDS.has(t));
  const generalEligibility = isGeneralEligibilityQuery(query, tokens);
  const profileGenderLower = (profile?.gender || "").trim().toLowerCase();
  const isOppositeGenderFamilyQuery =
    (profileGenderLower === "male" &&
      genderIntent.explicitFemale &&
      !genderIntent.explicitMale) ||
    (profileGenderLower === "female" &&
      genderIntent.explicitMale &&
      !genderIntent.explicitFemale);

  const eligibilityInput =
    profile && !isOppositeGenderFamilyQuery
      ? profileToEligibilityInput(profile)
      : null;

  const evaluatedPool = pool.map((scheme) => ({
    scheme,
    eligibility: eligibilityInput
      ? evaluateSchemeEligibility(scheme, eligibilityInput)
      : null,
  }));

  // For general eligibility ("what schemes am I eligible for?"), exclude confirmed ineligible items when possible
  const nonIneligible = evaluatedPool.filter(
    (entry) => !entry.eligibility || entry.eligibility.status !== "ineligible"
  );
  const activeEntries =
    generalEligibility && nonIneligible.length > 0 ? nonIneligible : evaluatedPool;

  const scored = activeEntries.map(({ scheme, eligibility }) => {
    const hiScheme = localizeScheme(scheme, "hi");
    const bnScheme = localizeScheme(scheme, "bn");
    let score = 0;
    const hay = [
      scheme.name,
      scheme.description,
      scheme.category,
      scheme.department,
      scheme.state_coverage,
      scheme.occupation_requirement,
      ...scheme.target_beneficiaries,
      ...scheme.benefits,
      hiScheme.name,
      hiScheme.description,
      hiScheme.department,
      localizeStateName(scheme.state_coverage, "hi"),
      ...hiScheme.target_beneficiaries,
      ...hiScheme.benefits,
      bnScheme.name,
      bnScheme.description,
      bnScheme.department,
      localizeStateName(scheme.state_coverage, "bn"),
      ...bnScheme.target_beneficiaries,
      ...bnScheme.benefits,
    ]
      .join(" ")
      .toLowerCase();

    for (const token of tokens) {
      if (hay.includes(token)) score += 3;
      if (
        scheme.name.toLowerCase().includes(token) ||
        hiScheme.name.toLowerCase().includes(token) ||
        bnScheme.name.toLowerCase().includes(token)
      ) {
        score += 4;
      }
    }

    // Multilingual semantic synonym boosts (English, Hindi, Bengali)
    if (
      genderIntent.explicitFemale &&
      (scheme.category === "women-child" || scheme.gender_requirement === "Female")
    ) {
      score += 6;
    }
    if (
      genderIntent.explicitMale &&
      scheme.gender_requirement === "Male"
    ) {
      score += 6;
    }
    if (
      (/(\b(student|study|college|school|scholarship|loan|tuition|exam)\b|छात्र|छात्रवृत्ति|स्कॉलरशिप|পড়াশোনা|বৃত্তি|ছাত্র)/i).test(q) &&
      scheme.category === "scholarships"
    ) {
      score += 6;
    }
    if (
      (/(\b(farm|farmer|crop|land|kisan|krishak|agri)\b|किसान|कृषि|फसल|কৃষক|কৃষি|জমি)/i).test(q) &&
      scheme.category === "farmers"
    ) {
      score += 6;
    }
    if (
      (/(\b(health|hospital|medical|doctor|insurance|treatment)\b|स्वास्थ्य|अस्पताल|चिकित्सा|স্বাস্থ্য|হাসপাতাল|চিকিৎসা)/i).test(q) &&
      scheme.category === "healthcare"
    ) {
      score += 6;
    }
    if (
      (/(\b(old|senior|elder|pension|60|retired)\b|बुजुर्ग|वरिष्ठ|पेंशन|প্রবীণ|পেনশন|বার্ধক্য)/i).test(q) &&
      scheme.category === "senior-citizens"
    ) {
      score += 6;
    }
    if (
      (/(\b(job|skill|training|business|loan|mudra|unemployed|work|yuva|yuba|juba|sathi|allowance|bharsha)\b|रोजगार|कौशल|व्यवसाय|युवा|साथी|बेरोजगार|ভাতা|দক্ষতা|চাকরি|কর্মসংস্থান|ব্যবসা|যুব|সাথী|বেকার|ভরসা)/i).test(q) &&
      scheme.category === "employment-skills"
    ) {
      score += 6;
    }
    if (
      (/(\b(disab|pwd|handicap|wheelchair|udid)\b|दिव्यांग|विकलांग|প্রতিবন্ধী)/i).test(q) &&
      scheme.category === "disability"
    ) {
      score += 6;
    }
    if (
      (/(\b(house|home|awas|housing|urban|shg)\b|आवास|घर|আবাসন|বাড়ি)/i).test(q) &&
      scheme.category === "housing-finance"
    ) {
      score += 6;
    }
    if (
      (/(\b(bengal|wb|kolkata|howrah|darjeeling|siliguri|bardhaman)\b|बंगाल|कोलकाता|বাংলা|পশ্চিমবঙ্গ|কলকাতা|হাওড়া)/i).test(q) &&
      scheme.state_coverage === "West Bengal"
    ) {
      score += 5;
    }

    if (profile?.state) {
      if (scheme.state_coverage === profile.state) score += 4;
      else if (scheme.state_coverage === "All India") score += 2;
    }

    if (eligibility) {
      if (eligibility.status === "eligible") score += 20;
      else if (eligibility.status === "potential") score += 14;
      else if (eligibility.status === "undetermined") score += 6;
    }

    // Prioritize matching gender-specific schemes alongside all-gender schemes
    if (
      (profileGenderLower === "female" && !genderIntent.explicitMale) ||
      (genderIntent.explicitFemale && !genderIntent.explicitMale)
    ) {
      if (scheme.gender_requirement === "Female") score += 8;
    } else if (
      (profileGenderLower === "male" && !genderIntent.explicitFemale) ||
      (genderIntent.explicitMale && !genderIntent.explicitFemale)
    ) {
      if (scheme.gender_requirement === "Male") score += 8;
    }

    return { scheme, score };
  });

  const preferredSpecificGender: "Female" | "Male" | null =
    genderIntent.explicitFemale && !genderIntent.explicitMale
      ? "Female"
      : genderIntent.explicitMale && !genderIntent.explicitFemale
      ? "Male"
      : profileGenderLower === "female"
      ? "Female"
      : profileGenderLower === "male"
      ? "Male"
      : null;

  const limit = generalEligibility ? 6 : 4;
  const ranked = scored
    .filter((x) => x.score > 0 || generalEligibility)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.scheme);

  if (ranked.length > 0) {
    return pickBalancedSchemes(ranked, preferredSpecificGender, limit);
  }

  return pickBalancedSchemes(
    activeEntries.map((e) => e.scheme),
    preferredSpecificGender,
    Math.min(limit, 4)
  );
}

const LANGUAGE_NAME: Record<SupportedLanguage, string> = {
  en: "English (clear plain Indian citizen English)",
  hi: "Hindi (Devanagari script — सरल और स्पष्ट हिंदी)",
  bn: "Bengali (Bengali script — সহজ ও স্পষ্ট বাংলা)",
};

async function tryExternalLlm(
  userMessage: string,
  schemes: Scheme[],
  language: SupportedLanguage,
  profile?: UserProfile | null
): Promise<{ text: string; mode: "gemini_api" | "openai_api" } | null> {
  const contextBlock = schemes
    .map(
      (s) =>
        `- [${s.scheme_id}] ${s.name} (${s.government_level}, ${s.state_coverage}) | Verification: ${s.verification_status} | Assistance: ${s.financial_assistance} | Eligibility: age ${s.min_age ?? "any"}-${s.max_age ?? "any"}, gender ${s.gender_requirement}, income: ${s.income_requirement_text} | Official URL: ${s.official_url ?? "Unavailable"}`
    )
    .join("\n");

  const systemInstruction = `You are GovtConnect Voice & Citizen Assistant, an independent Indian citizen-help guide (NOT an official government portal).
Rules:
1. Respond in ${LANGUAGE_NAME[language]}.
2. Ground every answer ONLY in the scheme records provided below. Never invent benefit amounts, deadlines, URLs, or eligibility rules.
3. Never assume eligibility from age alone—remind users to verify income, residency, and official rules.
4. Clearly state if a record is a "Demonstration Sample" or "Unverified", and tell users to confirm final rules on official .gov.in portals or nearby BSK/CSC centres.
5. Never ask for Aadhaar numbers, OTPs, passwords, or bank credentials.
6. Keep answers friendly, concise, spoken-friendly, and structured with clear bullet points.
7. Respect the user's profile gender: include applicable gender-specific schemes (e.g., Female-only for women, Male-only for men) alongside all-gender ("Any") schemes, and never recommend opposite-gender-only schemes unless the user explicitly asked for a family member (e.g., ma/mother/daughter/father/husband).

User profile summary (if signed in): ${
    profile
      ? `State: ${profile.state || "unspecified"}, Age: ${profile.age ?? "unspecified"}, Gender: ${profile.gender || "unspecified"}, Occupation: ${profile.occupation || "unspecified"}`
      : "Guest visitor"
  }

Available scheme records:
${contextBlock}`;

  const ai = getGeminiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: userMessage,
        config: {
          systemInstruction,
          temperature: 0.2,
        },
      });
      const text = response.text?.trim();
      if (text) return { text, mode: "gemini_api" };
    } catch {
      // Fall back cleanly
    }
  }

  if (process.env.OPENAI_API_KEY) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: userMessage },
          ],
          temperature: 0.2,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content;
        if (text) return { text, mode: "openai_api" };
      }
    } catch {
      // Fall back cleanly
    }
  }

  return null;
}

function buildSafetyNotice(
  language: SupportedLanguage,
  sensitiveReason: string
): string {
  if (language === "hi") {
    return `सुरक्षा सूचना: आपके संदेश में संभावित संवेदनशील जानकारी (${sensitiveReason}) पाई गई है। आपकी सुरक्षा के लिए GovtConnect कभी भी आधार नंबर, ओटीपी, पासवर्ड या बैंक विवरण एकत्र नहीं करता।\n\nकृपया संवेदनशील नंबर हटाकर अपना प्रश्न दोबारा पूछें।`;
  }
  if (language === "bn") {
    return `নিরাপত্তা সতর্কতা: আপনার বার্তায় সংবেদনশীল তথ্য (${sensitiveReason}) পাওয়া গেছে। আপনার নিরাপত্তার জন্য গভকানেক্ট কখনোই আধার নম্বর, ওটিপি, পাসওয়ার্ড বা ব্যাংকের তথ্য সংগ্রহ করে না।\n\nঅনুগ্রহ করে সংবেদনশীল তথ্য বাদ দিয়ে আবার প্রশ্ন করুন।`;
  }
  return `Security Notice: Your message appears to contain a ${sensitiveReason}. For your safety, GovtConnect never collects or processes Aadhaar numbers, OTPs, passwords, or banking credentials in the AI assistant.\n\nPlease remove any sensitive numbers or credentials and rephrase your question (for example: "What scholarships are available for undergraduate students in West Bengal?").`;
}

function buildLocalizedLocalReply(
  userMessage: string,
  matched: Scheme[],
  language: SupportedLanguage,
  profile?: UserProfile | null
): {
  reply: string;
  reminder: string;
  speechSummary: string;
  matchedCenters: AssistantMatchedCenter[];
} {
  const qLower = userMessage.toLowerCase();
  const isAskingAboutCenters =
    /(\b(office|center|centre|bsk|csc|where to apply|helpline|helpdesk)\b|केंद्र|कार्यालय|बीएसके|সহায়তা|কেন্দ্র|অফিস|বিএসকে)/i.test(
      qLower
    );

  const matchedCenters: AssistantMatchedCenter[] = isAskingAboutCenters
    ? listServiceCenters(profile?.state ? { state: profile.state } : undefined)
        .slice(0, 3)
        .map((c) => {
          const loc = localizeServiceCenter(c, language);
          return {
            name: loc.name,
            district: loc.district,
            state: loc.state,
            service_type: loc.service_type,
            address: loc.address,
            timings: loc.working_hours || loc.timings,
          };
        })
    : [];

  const profileGenderLabel =
    profile?.gender === "female"
      ? language === "hi"
        ? "महिला (महिला-विशेष व सभी के लिए योजनाएं)"
        : language === "bn"
        ? "মহিলা (শুধু মহিলা ও সবার জন্য প্রকল্প)"
        : "Female (women-only & all-gender schemes)"
      : profile?.gender === "male"
      ? language === "hi"
        ? "पुरुष (पुरुष-विशेष व सभी के लिए योजनाएं)"
        : language === "bn"
        ? "পুরুষ (শুধু পুরুষ ও সবার জন্য প্রকল্প)"
        : "Male (men-only & all-gender schemes)"
      : "";

  if (language === "hi") {
    const profileDetails = [
      profile?.state ? `राज्य: ${localizeStateName(profile.state, "hi")}` : "",
      profileGenderLabel ? `प्रोफ़ाइल: ${profileGenderLabel}` : "",
    ]
      .filter(Boolean)
      .join(", ");
    const stateNote = profileDetails ? ` (${profileDetails})` : "";
    const intro =
      matchedCenters.length > 0
        ? `आपके प्रश्न के लिए नजदीकी नागरिक सहायता केंद्र और GovtConnect योजना कैटलॉग${stateNote} से संबंधित प्रमुख योजनाएं नीचे दी गई हैं:`
        : `GovtConnect के योजना कैटलॉग${stateNote} के आधार पर आपके लिए सबसे प्रासंगिक योजनाएं नीचे व्यवस्थित की गई हैं:`;

    const reminder =
      "केवल आयु से पात्रता तय नहीं होती। आवेदन से पहले हमेशा संबंधित आधिकारिक .gov.in पोर्टल पर अंतिम नियम, समय-सीमा और आवश्यक दस्तावेज अवश्य जांचें।";

    const speechParts: string[] = [];
    if (matchedCenters.length > 0) {
      speechParts.push(
        `प्रमुख सहायता केंद्र: ${matchedCenters
          .map((c, idx) => `केंद्र ${idx + 1}: ${c.name}, ${c.district}`)
          .join("। ")}`
      );
    }
    if (matched.length > 0) {
      speechParts.push(
        `यहाँ ${matched.length} संबंधित योजनाएं हैं। ${matched
          .map((rawS, idx) => {
            const s = localizeScheme(rawS, "hi");
            return `योजना ${idx + 1}: ${s.name}। लाभ: ${s.financial_assistance}`;
          })
          .join("। ")}`
      );
    }
    speechParts.push(
      "आवेदन से पहले हमेशा आधिकारिक .gov.in पोर्टल पर अंतिम नियम जांचें।"
    );

    return {
      reply: intro,
      reminder,
      speechSummary: cleanForSpeech(speechParts.join("। ")),
      matchedCenters,
    };
  }

  if (language === "bn") {
    const profileDetails = [
      profile?.state ? `আপনার রাজ্য: ${localizeStateName(profile.state, "bn")}` : "",
      profileGenderLabel ? `প্রোফাইল: ${profileGenderLabel}` : "",
    ]
      .filter(Boolean)
      .join(", ");
    const stateNote = profileDetails ? ` (${profileDetails})` : "";
    const intro =
      matchedCenters.length > 0
        ? `আপনার প্রশ্নের জন্য নিকটবর্তী নাগরিক সহায়তা কেন্দ্র এবং গভকানেক্ট-এর প্রকল্প তালিকা${stateNote} অনুযায়ী উপযুক্ত প্রকল্পগুলি নিচে সাজিয়ে দেওয়া হলো:`
        : `গভকানেক্ট-এর প্রকল্প তালিকা${stateNote} অনুযায়ী আপনার জন্য সবচেয়ে উপযুক্ত প্রকল্পগুলি নিচে সাজিয়ে দেওয়া হলো:`;

    const reminder =
      "কেবল বয়সের ভিত্তিতে যোগ্যতা নিশ্চিত করা হয় না। আবেদনের আগে অবশ্যই সংশ্লিষ্ট সরকারি .gov.in পোর্টালে চূড়ান্ত নিয়মাবলি, সময়সীমা ও প্রয়োজনীয় নথিপত্র যাচাই করে নিন।";

    const speechParts: string[] = [];
    if (matchedCenters.length > 0) {
      speechParts.push(
        `প্রধান সহায়তা কেন্দ্র: ${matchedCenters
          .map(
            (c, idx) => `কেন্দ্র ${toBengaliDigits(idx + 1)}: ${c.name}, ${c.district}`
          )
          .join("। ")}`
      );
    }
    if (matched.length > 0) {
      speechParts.push(
        `এখানে ${toBengaliDigits(matched.length)}টি প্রাসঙ্গিক প্রকল্প রয়েছে। ${matched
          .map((rawS, idx) => {
            const s = localizeScheme(rawS, "bn");
            return `প্রকল্প ${toBengaliDigits(idx + 1)}: ${s.name}। সুবিধা: ${s.financial_assistance}`;
          })
          .join("। ")}`
      );
    }
    speechParts.push(
      "আবেদনের আগে অবশ্যই সংশ্লিষ্ট সরকারি .gov.in পোর্টালে চূড়ান্ত নিয়মাবলি যাচাই করে নিন।"
    );

    return {
      reply: intro,
      reminder,
      speechSummary: cleanForSpeech(speechParts.join("। ")),
      matchedCenters,
    };
  }

  const profileDetails = [
    profile?.state ? `state: ${profile.state}` : "",
    profileGenderLabel ? `profile: ${profileGenderLabel}` : "",
  ]
    .filter(Boolean)
    .join(", ");
  const stateNote = profileDetails
    ? ` (considering your ${profileDetails})`
    : "";
  const intro =
    matchedCenters.length > 0
      ? `Here are public citizen facilitation centres and the most relevant schemes from GovtConnect's catalog${stateNote}:`
      : `Based on GovtConnect's catalog${stateNote}, here are the most relevant schemes arranged for easy review:`;

  const reminder =
    "GovtConnect is an independent discovery service and never assumes eligibility from age alone. Always verify final eligibility criteria, deadlines, and official circulars on the linked .gov.in portal before applying.";

  const speechParts: string[] = [];
  if (matchedCenters.length > 0) {
    speechParts.push(
      `Here are ${matchedCenters.length} citizen facilitation centres. ${matchedCenters
        .map(
          (c, idx) =>
            `Centre ${idx + 1}: ${c.name} in ${c.district}, ${c.state}`
        )
        .join(". ")}`
    );
  }
  if (matched.length > 0) {
    const schemeWord = matched.length === 1 ? "scheme" : "schemes";
    speechParts.push(
      `Here are ${matched.length} relevant ${schemeWord}. ${matched
        .map(
          (s, idx) =>
            `Scheme ${idx + 1}: ${s.name}. Benefits: ${s.financial_assistance}`
        )
        .join(". ")}`
    );
  }
  speechParts.push(
    "Always verify final eligibility and deadlines on the official .gov.in portal before applying."
  );

  return {
    reply: intro,
    reminder,
    speechSummary: cleanForSpeech(speechParts.join(". ")),
    matchedCenters,
  };
}

export async function generateAssistantReply(
  userMessage: string,
  profile?: UserProfile | null,
  language: SupportedLanguage = "en"
): Promise<AssistantReply> {
  const sensitiveReason = detectSensitiveInput(userMessage);
  if (sensitiveReason) {
    const notice = buildSafetyNotice(language, sensitiveReason);
    return {
      safetyBlocked: true,
      language,
      reply: notice,
      speechSummary: cleanForSpeech(notice),
      matchedSchemes: [],
      sourceMode: "local_verified_engine",
    };
  }

  const matched = findRelevantSchemes(userMessage, profile);
  const external = await tryExternalLlm(userMessage, matched, language, profile);

  const mappedSchemes: AssistantMatchedScheme[] = matched.map((raw) => {
    const loc = localizeScheme(raw, language);
    return {
      scheme_id: raw.scheme_id,
      slug: raw.slug,
      name: loc.name,
      government_level: localizeOption("governmentLevel", raw.government_level, language),
      state_coverage: localizeStateName(raw.state_coverage, language),
      min_age: raw.min_age,
      max_age: raw.max_age,
      gender_requirement: localizeOption("gender", raw.gender_requirement, language),
      income_requirement_text: loc.income_requirement_text,
      financial_assistance: loc.financial_assistance,
      required_documents_preview: loc.required_documents
        .slice(0, 4)
        .map((d) => d.name),
      verification_status: raw.verification_status,
      official_url: raw.official_url,
    };
  });

  if (external) {
    return {
      reply: external.text,
      speechSummary: cleanForSpeech(external.text),
      language,
      safetyBlocked: false,
      matchedSchemes: mappedSchemes,
      sourceMode: external.mode,
    };
  }

  const localized = buildLocalizedLocalReply(
    userMessage,
    matched,
    language,
    profile
  );

  return {
    reply: localized.reply,
    reminder: localized.reminder,
    speechSummary: localized.speechSummary,
    language,
    safetyBlocked: false,
    matchedSchemes: mappedSchemes,
    matchedCenters:
      localized.matchedCenters.length > 0 ? localized.matchedCenters : undefined,
    sourceMode: "local_verified_engine",
  };
}
