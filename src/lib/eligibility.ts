import { INCOME_RANGE_OPTIONS } from "@/lib/constants/categories";
import type { SupportedLanguage } from "@/lib/i18n";
import {
  localizeDistrictName,
  localizeOption,
  localizeScheme,
  localizeStateName,
} from "@/lib/locales/helpers";
import type { EligibilityInput, EligibilityResult, Scheme } from "@/lib/types";

const EDUCATION_RANK: Record<string, number> = {
  "No Formal Schooling": 0,
  "Primary (Class 1-5)": 1,
  "Middle / Secondary (Class 6-10)": 2,
  "Higher Secondary (Class 11-12)": 3,
  "ITI / Diploma": 4,
  "Undergraduate (UG)": 5,
  "Postgraduate (PG)": 6,
  "Doctoral / Professional": 7,
};

function resolveEffectiveIncome(
  input: EligibilityInput,
  language: SupportedLanguage = "en"
): {
  amount: number | null;
  sourceLabel: string;
} {
  const perYear = language === "hi" ? "/वर्ष" : "/year";
  if (
    input.annual_income_inr !== null &&
    !Number.isNaN(input.annual_income_inr)
  ) {
    return {
      amount: input.annual_income_inr,
      sourceLabel: `₹${input.annual_income_inr.toLocaleString("en-IN")}${perYear}`,
    };
  }
  if (input.annual_income_range) {
    const matched = INCOME_RANGE_OPTIONS.find(
      (opt) => opt.value === input.annual_income_range
    );
    if (matched && matched.midpointInr !== null) {
      return {
        amount: matched.midpointInr,
        sourceLabel: localizeOption("incomeRange", matched.label, language),
      };
    }
  }
  return { amount: null, sourceLabel: "" };
}

function countProvidedSignals(input: EligibilityInput): number {
  const { amount } = resolveEffectiveIncome(input);
  return [
    input.age !== null && !Number.isNaN(input.age),
    Boolean(input.gender && input.gender !== "prefer_not_to_say"),
    Boolean(input.state),
    Boolean(input.education_level),
    Boolean(input.occupation || input.employment_status),
    input.is_student || input.is_farmer || input.is_entrepreneur,
    amount !== null || Boolean(input.income_category),
    Boolean(
      input.social_category &&
        input.social_category !== "Prefer not to specify"
    ),
    input.has_disability,
    Boolean(input.marital_status),
  ].filter(Boolean).length;
}

export function evaluateSchemeEligibility(
  scheme: Scheme,
  input: EligibilityInput,
  language: SupportedLanguage = "en"
): EligibilityResult {
  const hi = language === "hi";
  const locScheme = localizeScheme(scheme, language);
  const dispState = localizeStateName(scheme.state_coverage, language);
  const dispInputState = input.state ? localizeStateName(input.state, language) : "";
  const dispInputDist = input.district ? localizeDistrictName(input.district, language) : "";
  const dispGenderReq = localizeOption("gender", scheme.gender_requirement, language);
  const dispInputGender = input.gender ? localizeOption("gender", input.gender, language) : "";
  const dispOccReq = localizeOption("occupation", scheme.occupation_requirement, language);
  const dispEduReq = localizeOption("education", scheme.education_requirement, language);
  const dispInputEdu = input.education_level
    ? localizeOption("education", input.education_level, language)
    : "";
  const dispSocReq = localizeOption("socialCategory", scheme.social_category_requirement, language);
  const dispInputSoc = input.social_category
    ? localizeOption("socialCategory", input.social_category, language)
    : "";

  const matchedRules: string[] = [];
  const verifyConditions: string[] = [];
  const unmetRules: string[] = [];
  let missingCoreCondition = false;

  const { amount: effectiveIncome, sourceLabel: incomeLabel } =
    resolveEffectiveIncome(input, language);
  const providedSignals = countProvidedSignals(input);
  const specific = input.scheme_specific || {};

  // 1. State / Geographic / Rural-Urban Coverage
  if (scheme.state_coverage === "All India") {
    matchedRules.push(
      hi
        ? "केंद्रीय / अखिल भारतीय योजना पूरे देश में लागू होती है"
        : "Central / Pan-India coverage applies nationwide"
    );
  } else if (!input.state) {
    missingCoreCondition = true;
    verifyConditions.push(
      hi
        ? `${dispState} में निवास आवश्यक (राज्य अभी चुना नहीं गया)`
        : `Requires residency in ${scheme.state_coverage} (state not yet specified)`
    );
  } else if (input.state.toLowerCase() === scheme.state_coverage.toLowerCase()) {
    matchedRules.push(
      hi
        ? `राज्य निवास ${dispState} से मेल खाता है`
        : `State residency matches ${scheme.state_coverage}`
    );
  } else {
    unmetRules.push(
      hi
        ? `केवल ${dispState} के निवासियों के लिए (चयनित राज्य: ${dispInputState})`
        : `Restricted to ${scheme.state_coverage} residents (entered state: ${input.state})`
    );
  }

  if (
    scheme.district_coverage &&
    !scheme.district_coverage.toLowerCase().startsWith("all")
  ) {
    if (!input.district) {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? `जिला-विशिष्ट कवरेज (${locScheme.district_coverage}) — उपलब्धता पुष्टि हेतु अपना जिला चुनें`
          : `District-specific coverage (${scheme.district_coverage}) — select your district to confirm availability`
      );
    } else if (
      scheme.district_coverage.toLowerCase().includes(input.district.toLowerCase())
    ) {
      matchedRules.push(
        hi
          ? `जिला ${dispInputDist} योजना के कार्यक्षेत्र में आता है`
          : `District ${input.district} falls under scheme coverage`
      );
    } else {
      unmetRules.push(
        hi
          ? `केवल ${locScheme.district_coverage} तक सीमित (चयनित जिला: ${dispInputDist})`
          : `Limited to ${scheme.district_coverage} (entered district: ${input.district})`
      );
    }
  }

  if (scheme.scheme_id === "WB-KOL-MUNICIPAL-SKILL-016") {
    if (input.residence_type === "rural") {
      unmetRules.push(
        hi
          ? "शहरी स्वयं सहायता समूहों और शहरी पथ विक्रेताओं के लिए लक्षित (ग्रामीण क्षेत्र चुना गया)"
          : "Targeted at urban Self-Help Groups and urban street vendors (entered Rural area)"
      );
    } else if (input.residence_type === "urban") {
      matchedRules.push(
        hi
          ? "शहरी निवास प्रकार नगर पालिका आजीविका मानदंड से मेल खाता है"
          : "Urban area type matches municipal livelihood criteria"
      );
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? "पुष्टि करें कि क्या आप शहरी नगर पालिका वार्ड में निवास करते हैं"
          : "Confirm whether you reside in an urban municipal ward"
      );
    }
  }

  // 2. Age Requirement
  const isVayaVandanaSenior =
    scheme.scheme_id === "IN-NHA-PMJAY-008" &&
    input.age !== null &&
    !Number.isNaN(input.age) &&
    input.age >= 70;

  if (scheme.min_age !== null || scheme.max_age !== null) {
    if (input.age === null || Number.isNaN(input.age)) {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? `आयु सीमा: ${scheme.min_age ?? "0"} से ${
              scheme.max_age ?? "कोई ऊपरी सीमा नहीं"
            } वर्ष (आयु दर्ज नहीं की गई)`
          : `Age requirement: ${scheme.min_age ?? "0"} to ${
              scheme.max_age ?? "no upper limit"
            } years (age not provided)`
      );
    } else {
      const minOk = scheme.min_age === null || input.age >= scheme.min_age;
      const maxOk = scheme.max_age === null || input.age <= scheme.max_age;
      if (minOk && maxOk) {
        matchedRules.push(
          hi
            ? `आयु ${input.age} वर्ष (${scheme.min_age ?? "0"}–${
                scheme.max_age ?? "कोई भी"
              } वर्ष) सीमा के अनुरूप है`
            : `Age ${input.age} fits ${scheme.min_age ?? "0"}–${
                scheme.max_age ?? "any"
              } years`
        );
      } else {
        unmetRules.push(
          hi
            ? `आयु ${input.age} वर्ष निर्धारित सीमा (${
                scheme.min_age ?? "0"
              }–${scheme.max_age ?? "कोई ऊपरी सीमा नहीं"} वर्ष) से बाहर है`
            : `Age ${input.age} is outside scheme range (${
                scheme.min_age ?? "0"
              }–${scheme.max_age ?? "no upper limit"} years)`
        );
      }
    }
  } else {
    matchedRules.push(
      hi
        ? "कोई निश्चित न्यूनतम या अधिकतम आयु सीमा नहीं"
        : "No fixed minimum or maximum age cutoff"
    );
  }

  if (isVayaVandanaSenior) {
    matchedRules.push(
      hi
        ? "70+ आयु PM-JAY वय वंदना वरिष्ठ नागरिक श्रेणी के अंतर्गत पात्र है"
        : "Age 70+ qualifies under the PM-JAY Vaya Vandana senior citizen pathway"
    );
  }

  // 3. Gender Requirement
  if (scheme.gender_requirement !== "Any") {
    if (!input.gender || input.gender === "prefer_not_to_say") {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? `यह योजना विशेष रूप से ${dispGenderReq} आवेदकों के लिए है (लिंग चयनित नहीं)`
          : `Targeted exclusively at ${scheme.gender_requirement} applicants (gender not disclosed)`
      );
    } else if (
      input.gender.toLowerCase() === scheme.gender_requirement.toLowerCase()
    ) {
      matchedRules.push(
        hi ? `लिंग शर्त मेल खाती है (${dispGenderReq})` : `Gender matches (${scheme.gender_requirement})`
      );
    } else {
      unmetRules.push(
        hi
          ? `केवल ${dispGenderReq} आवेदकों तक सीमित (चयनित: ${dispInputGender})`
          : `Restricted to ${scheme.gender_requirement} applicants (entered: ${input.gender})`
      );
    }
  }

  // 4. Financial Information & Economic Category
  if (scheme.income_limit_inr !== null) {
    if (effectiveIncome === null) {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? `वार्षिक पारिवारिक आय सीमा: ₹${scheme.income_limit_inr.toLocaleString(
              "en-IN"
            )}/वर्ष तक (आय दर्ज नहीं की गई)`
          : `Annual family income ceiling: up to ₹${scheme.income_limit_inr.toLocaleString(
              "en-IN"
            )}/year (income not provided)`
      );
    } else if (effectiveIncome <= scheme.income_limit_inr) {
      matchedRules.push(
        hi
          ? `आय (${incomeLabel}) ₹${scheme.income_limit_inr.toLocaleString(
              "en-IN"
            )}/वर्ष सीमा के भीतर है`
          : `Income (${incomeLabel}) is within the ₹${scheme.income_limit_inr.toLocaleString(
              "en-IN"
            )}/year ceiling`
      );
    } else {
      unmetRules.push(
        hi
          ? `आय (${incomeLabel}) ₹${scheme.income_limit_inr.toLocaleString(
              "en-IN"
            )}/वर्ष की अधिकतम सीमा से अधिक है`
          : `Income (${incomeLabel}) exceeds the ₹${scheme.income_limit_inr.toLocaleString(
              "en-IN"
            )}/year limit`
      );
    }
  } else if (scheme.income_requirement_text.toLowerCase().includes("bpl")) {
    if (input.income_category === "BPL" || input.income_category === "AAY") {
      matchedRules.push(
        hi
          ? `आर्थिक श्रेणी (${localizeOption("incomeCategory", input.income_category, language)}) BPL मानदंड से मेल खाती है`
          : `Economic category (${input.income_category}) aligns with BPL criteria`
      );
    } else if (input.income_category === "APL" && specific.bpl_or_secc_listed !== "yes") {
      unmetRules.push(
        hi
          ? "आधिकारिक राज्य BPL / SECC सूची में नाम आवश्यक (APL श्रेणी दर्ज)"
          : "Requires official State BPL / SECC inclusion (entered APL household)"
      );
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? `BPL / SECC सूचीबद्धता आवश्यक (${locScheme.income_requirement_text})`
          : `Requires BPL / SECC inclusion (${scheme.income_requirement_text})`
      );
    }
  }

  // BPL / SECC check if explicitly answered in Step 4
  const requiresSeccOrBpl = scheme.other_eligibility.some(
    (c) => c.toLowerCase().includes("secc") || c.toLowerCase().includes("bpl")
  );
  if (requiresSeccOrBpl && !isVayaVandanaSenior) {
    if (specific.bpl_or_secc_listed === "yes") {
      matchedRules.push(
        hi
          ? "SECC / BPL लाभार्थी सूची में शामिल होने की पुष्टि हुई"
          : "Confirmed inclusion in SECC / BPL beneficiary records"
      );
    } else if (specific.bpl_or_secc_listed === "no") {
      if (scheme.scheme_id === "IN-NSAP-IGNOAPS-010") {
        unmetRules.push(
          hi
            ? "राज्य BPL / SECC डेटाबेस में परिवार का नाम आवश्यक"
            : "Requires household listing in State BPL / SECC database"
        );
      } else {
        verifyConditions.push(
          hi
            ? "परिवार SECC-2011 में सूचीबद्ध नहीं है; राज्य विस्तार या वय वंदना (70+) नियम जांचें"
            : "Household not listed in SECC-2011; verify state-specific extensions or Vaya Vandana (70+)"
        );
      }
    } else if (input.income_category !== "BPL" && input.income_category !== "AAY") {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? "पुष्टि करें कि क्या आपका परिवार SECC-2011 / BPL सूची में दर्ज है"
          : "Confirm whether your household appears in SECC-2011 / BPL list"
      );
    }
  }

  // 5. Employment, Occupation, Student, Farmer & Entrepreneur Checks
  const empStatus = (input.employment_status || "").toLowerCase();
  const occLower = input.occupation.toLowerCase();
  const reqOcc = scheme.occupation_requirement.toLowerCase();

  if (reqOcc.includes("except permanent govt")) {
    if (empStatus === "employed_govt") {
      unmetRules.push(
        hi
          ? "स्थायी सरकारी / PSU वेतनभोगी कर्मचारी इस योजना से बाहर हैं"
          : "Permanent Government / PSU salaried employees are excluded from this scheme"
      );
    } else if (empStatus || input.occupation) {
      matchedRules.push(
        hi
          ? "वर्जित स्थायी सरकारी / PSU वेतनभोगी श्रेणी में नहीं हैं"
          : "Not in excluded permanent Government/PSU salaried service"
      );
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? "पुष्टि करें कि आवेदक स्थायी सरकारी / PSU वेतनभोगी कर्मचारी नहीं है"
          : "Confirm applicant is not a permanent Government / PSU salaried employee"
      );
    }
  } else if (reqOcc !== "any" && !reqOcc.startsWith("any (")) {
    const isFarmerMatch =
      reqOcc.includes("farmer") &&
      (input.is_farmer || occLower.includes("farmer"));
    const isStudentMatch =
      reqOcc.includes("student") &&
      (input.is_student || occLower.includes("student") || empStatus === "student");
    const isUnemployedMatch =
      reqOcc.includes("unemployed") &&
      (occLower.includes("unemployed") || empStatus === "unemployed");
    const isBizMatch =
      (reqOcc.includes("self-employed") || reqOcc.includes("business")) &&
      (input.is_entrepreneur ||
        occLower.includes("self-employed") ||
        occLower.includes("business") ||
        empStatus === "self_employed");

    if (isFarmerMatch || isStudentMatch || isUnemployedMatch || isBizMatch) {
      matchedRules.push(
        hi
          ? `व्यवसाय / गतिविधि लक्षित समूह से मेल खाती है (${dispOccReq})`
          : `Occupation / activity matches target group (${scheme.occupation_requirement})`
      );
    } else if (
      !input.occupation &&
      !empStatus &&
      !input.is_student &&
      !input.is_farmer &&
      !input.is_entrepreneur
    ) {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? `आवश्यक व्यवसाय या स्थिति: ${dispOccReq}`
          : `Requires occupation or status: ${scheme.occupation_requirement}`
      );
    } else {
      unmetRules.push(
        hi
          ? `यह योजना केवल ${dispOccReq} तक सीमित है (प्रोफ़ाइल मेल नहीं खाती)`
          : `Scheme is restricted to ${scheme.occupation_requirement} (entered profile does not match)`
      );
    }
  }

  // 6. Education Level Checks
  const eduReq = scheme.education_requirement.toLowerCase();
  const userEduRank = input.education_level
    ? EDUCATION_RANK[input.education_level] ?? null
    : null;

  if (eduReq !== "any") {
    if (!input.education_level) {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? `शैक्षिक योग्यता आवश्यकता: ${dispEduReq}`
          : `Education requirement: ${scheme.education_requirement}`
      );
    } else if (eduReq.includes("class 11") || eduReq.includes("higher secondary")) {
      if (userEduRank !== null && userEduRank >= 3) {
        matchedRules.push(
          hi
            ? `शैक्षिक स्तर (${dispInputEdu}) कक्षा 11+ / उच्च अध्ययन शर्त पूरा करता है`
            : `Education level (${input.education_level}) meets Class 11+ / higher study requirement`
        );
      } else {
        unmetRules.push(
          hi
            ? `कक्षा 11–12 या उच्च नामांकन आवश्यक (चयनित: ${dispInputEdu})`
            : `Requires Class 11–12 or higher enrollment (entered: ${input.education_level})`
        );
      }
    } else if (eduReq.includes("class 10")) {
      if (userEduRank !== null && userEduRank >= 2) {
        matchedRules.push(
          hi
            ? `शैक्षिक स्तर (${dispInputEdu}) कक्षा 10+ दायरे से मेल खाता है`
            : `Education level (${input.education_level}) meets Class 10+ scope`
        );
      } else {
        unmetRules.push(
          hi
            ? `कक्षा 10 और आगे का नामांकन आवश्यक (चयनित: ${dispInputEdu})`
            : `Requires Class 10 onwards enrollment (entered: ${input.education_level})`
        );
      }
    } else if (eduReq.includes("class viii") || eduReq.includes("class 8")) {
      if (userEduRank !== null && userEduRank >= 2) {
        matchedRules.push(
          hi
            ? `शैक्षिक स्तर (${dispInputEdu}) कक्षा VIII+ शर्त के अनुरूप है`
            : `Education level (${input.education_level}) aligns with Class VIII+ requirement`
        );
      } else {
        unmetRules.push(
          hi
            ? `कक्षा VIII–XII या कॉलेज/व्यावसायिक पाठ्यक्रम में नामांकन आवश्यक (चयनित: ${dispInputEdu})`
            : `Requires enrollment in Class VIII–XII or college/vocational course (entered: ${input.education_level})`
        );
      }
    } else if (eduReq.includes("class 5")) {
      if (userEduRank !== null && userEduRank >= 1) {
        matchedRules.push(
          hi
            ? `शैक्षिक स्तर (${dispInputEdu}) कौशल पाठ्यक्रम प्रवेश मानक पूरा करता है`
            : `Education level (${input.education_level}) satisfies skill course entry norms`
        );
      } else {
        verifyConditions.push(
          hi
            ? `जॉब-रोल शैक्षिक मानक जांचें (${dispEduReq})`
            : `Confirm job-role schooling norm (${scheme.education_requirement})`
        );
      }
    } else {
      matchedRules.push(
        hi
          ? `शैक्षिक पृष्ठभूमि दर्ज (${dispInputEdu})`
          : `Education background noted (${input.education_level})`
      );
    }
  }

  // 7. Social Category Checks
  const socReq = scheme.social_category_requirement.toLowerCase();
  const userSoc = input.social_category;
  if (socReq.includes("sc / st / obc") || socReq.includes("sc/st/obc")) {
    const eligibleSocCategories = [
      "SC (Scheduled Caste)",
      "ST (Scheduled Tribe)",
      "OBC (Other Backward Class)",
      "EWS (Economically Weaker Section)",
      "Minority",
    ];
    const hasQualifyingPwd =
      input.has_disability &&
      (input.disability_percentage === null || input.disability_percentage >= 40);

    if (eligibleSocCategories.includes(userSoc) || hasQualifyingPwd || input.income_category === "EWS") {
      matchedRules.push(
        hi
          ? `आरक्षित/छात्रवृत्ति उप-योजना श्रेणी से मेल खाता है (${dispInputSoc || (input.income_category === "EWS" ? "EWS" : "40%+ दिव्यांग")})`
          : `Matches reserved/scholarship sub-scheme category (${userSoc || (input.income_category === "EWS" ? "EWS" : "40%+ PwD")})`
      );
    } else if (!userSoc || userSoc === "Prefer not to specify") {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? `सामाजिक श्रेणी / छात्रवृत्ति धारा आवश्यक (${dispSocReq})`
          : `Social category / scholarship stream required (${scheme.social_category_requirement})`
      );
    } else {
      unmetRules.push(
        hi
          ? `NSP पोस्ट-मैट्रिक उप-योजनाओं के लिए SC, ST, OBC, अल्पसंख्यक, EWS या 40%+ दिव्यांग पात्रता आवश्यक (चयनित: ${dispInputSoc})`
          : `NSP post-matric sub-schemes require SC, ST, OBC, Minority, EWS, or 40%+ PwD eligibility (entered: ${userSoc})`
      );
    }
  } else if (socReq.includes("enhanced rate for sc/st") && (userSoc.startsWith("SC") || userSoc.startsWith("ST"))) {
    matchedRules.push(
      hi
        ? `${locScheme.name} के अंतर्गत बढ़ी हुई SC/ST सहायता दर के लिए पात्र`
        : `Eligible for enhanced SC/ST transfer tier under ${scheme.name}`
    );
  }

  // 8. Disability Checks
  const disReqLower = scheme.disability_requirement.toLowerCase();
  if (disReqLower.includes("40% or more") || scheme.category === "disability") {
    if (input.has_disability) {
      if (
        input.disability_percentage !== null &&
        input.disability_percentage < 40
      ) {
        unmetRules.push(
          hi
            ? `40%+ बेंचमार्क दिव्यांगता प्रमाण पत्र आवश्यक (दर्ज: ${input.disability_percentage}%)`
            : `Requires 40%+ benchmark disability certificate (entered: ${input.disability_percentage}%)`
        );
      } else if (input.disability_percentage !== null) {
        matchedRules.push(
          hi
            ? `40%+ बेंचमार्क दिव्यांगता मानदंड पूरा होता है (${input.disability_percentage}%)`
            : `Meets 40%+ benchmark disability requirement (${input.disability_percentage}%)`
        );
      } else {
        matchedRules.push(
          hi
            ? "दिव्यांगता स्थिति दर्ज है (मेडिकल बोर्ड से 40%+ UDID जांचें)"
            : "Disability status indicated (confirm 40%+ UDID medical assessment)"
        );
        verifyConditions.push(
          hi
            ? "पुष्टि करें कि मेडिकल बोर्ड द्वारा प्रमाणित दिव्यांगता 40% या अधिक है"
            : "Confirm certified disability percentage is 40% or higher via Medical Board"
        );
      }
    } else if (providedSignals < 2) {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? "40%+ बेंचमार्क दिव्यांग व्यक्ति स्थिति आवश्यक — यदि लागू हो तो चुनें"
          : "Requires Person with Disability (40%+ benchmark) status — confirm if applicable"
      );
    } else {
      unmetRules.push(
        hi
          ? "40%+ बेंचमार्क दिव्यांग व्यक्ति स्थिति आवश्यक"
          : `Requires Person with Disability (40%+ benchmark) status`
      );
    }
  } else if (
    input.has_disability &&
    disReqLower.includes("relaxed")
  ) {
    matchedRules.push(
      hi
        ? "40%+ दिव्यांग आवेदकों के लिए आय सीमा में छूट लागू होती है"
        : "Income ceiling relaxation applies for applicants with 40%+ disability"
    );
  }

  // 9. Marital & Family Status Checks
  const requiresUnmarried = scheme.other_eligibility.some((c) =>
    c.toLowerCase().includes("unmarried")
  );
  const isMarriageGrant = scheme.scheme_id === "WB-WCD-RUPASHREE-015";
  if (requiresUnmarried || isMarriageGrant) {
    if (!input.marital_status) {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? isMarriageGrant
            ? "आवेदिका अविवाहित होनी चाहिए और पहले विवाह के लिए आवेदन कर रही हो"
            : "आवेदन के समय आवेदिका का अविवाहित होना आवश्यक है"
          : isMarriageGrant
          ? "Applicant must be unmarried and applying for her first marriage"
          : "Applicant must be unmarried at the time of application"
      );
    } else if (input.marital_status === "unmarried") {
      matchedRules.push(
        hi ? "आवश्यकतानुसार वैवाहिक स्थिति अविवाहित है" : "Marital status is Unmarried as required"
      );
    } else {
      unmetRules.push(
        hi
          ? `योजना के लिए आवेदिका का अविवाहित होना आवश्यक है (चयनित: ${localizeOption("maritalStatus", input.marital_status, language)})`
          : `Scheme requires applicant to be unmarried (entered: ${input.marital_status})`
      );
    }
  }

  // 10. Scheme-Specific Conditions from Step 4
  const requiresCultivableLand = scheme.other_eligibility.some((c) =>
    c.toLowerCase().includes("cultivable land")
  );
  if (requiresCultivableLand) {
    if (specific.cultivable_land_status === "yes") {
      matchedRules.push(
        hi
          ? "कृषि योग्य भूमि / दर्ज बटाईदार या पट्टा अभिलेख की पुष्टि हुई"
          : "Confirmed cultivable land / recorded Bargadar / Patta holding"
      );
    } else if (specific.cultivable_land_status === "no") {
      unmetRules.push(
        hi
          ? "भू-अभिलेख (RoR) में दर्ज कृषि योग्य भूमि या वैध बटाईदार/पट्टा होना आवश्यक"
          : "Requires cultivable land recorded in RoR/land records or valid Bargadar/Patta status"
      );
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? "भूमि अभिलेख में कृषि योग्य भूमि स्वामित्व या बटाईदार/पट्टा की पुष्टि करें"
          : "Confirm cultivable land ownership or Bargadar/Patta record in land registry"
      );
    }
  }

  const requiresNoPuccaHouse = scheme.other_eligibility.some((c) =>
    c.toLowerCase().includes("pucca house")
  );
  if (requiresNoPuccaHouse) {
    if (specific.pucca_house_ownership === "no") {
      matchedRules.push(
        hi
          ? "पुष्टि हुई कि परिवार के पास पहले से पक्का मकान नहीं है"
          : "Confirmed family does not currently own a pucca house"
      );
    } else if (specific.pucca_house_ownership === "yes") {
      unmetRules.push(
        hi
          ? "PMAY उन परिवारों को बाहर रखता है जिनके पास भारत में कहीं भी पक्का मकान है"
          : "PMAY excludes households that already own a pucca house anywhere in India"
      );
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? "पुष्टि करें कि लाभार्थी परिवार के पास पहले से पक्का मकान नहीं है"
          : "Confirm beneficiary household does not already own a pucca house"
      );
    }
  }

  if (scheme.scheme_id === "WB-KOL-MUNICIPAL-SKILL-016") {
    if (specific.urban_shg_or_vendor === "yes") {
      matchedRules.push(
        hi
          ? "सक्रिय शहरी स्वयं सहायता समूह सदस्यता या पथ विक्रेता पहचान की पुष्टि हुई"
          : "Confirmed active urban SHG membership or street vendor ID"
      );
    } else if (specific.urban_shg_or_vendor === "no") {
      unmetRules.push(
        hi
          ? "पंजीकृत शहरी स्वयं सहायता समूह या पथ विक्रेता पंजीकरण आवश्यक"
          : "Requires active membership in a registered urban SHG or street vendor ID"
      );
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        hi
          ? "पंजीकृत शहरी SHG सदस्यता या शहरी पथ विक्रेता पंजीकरण की पुष्टि करें"
          : "Confirm active registered urban SHG membership or urban street vendor registration"
      );
    }
  }

  // Append remaining documentary / portal conditions from the scheme record
  scheme.other_eligibility.forEach((cond, idx) => {
    const lc = cond.toLowerCase();
    const alreadyCovered =
      lc.includes("unmarried") ||
      lc.includes("cultivable land") ||
      lc.includes("pucca house") ||
      lc.includes("secc") ||
      lc.includes("bpl") ||
      lc.includes("shg") ||
      (lc.includes("resident of west bengal") && input.state === "West Bengal") ||
      (lc.includes("domicile of west bengal") && input.state === "West Bengal");

    const localizedCond = locScheme.other_eligibility[idx] || cond;
    if (!alreadyCovered && !verifyConditions.includes(localizedCond)) {
      verifyConditions.push(localizedCond);
    }
  });

  if (scheme.verification_status === "unverified") {
    verifyConditions.unshift(
      hi
        ? "GovtConnect में आधिकारिक योजना शर्तें असत्यापित हैं — सीधे संबंधित विभाग से पुष्टि करें।"
        : "Official scheme terms are marked Unverified in GovtConnect — confirm directly with the administering department."
    );
  }

  // 4-Way Deterministic Classification
  let status: EligibilityResult["status"];
  if (unmetRules.length > 0) {
    status = "ineligible";
  } else if (
    providedSignals < 2 ||
    scheme.verification_status === "unverified"
  ) {
    status = "undetermined";
  } else if (missingCoreCondition) {
    status = "potential";
  } else {
    status = "eligible";
  }

  const totalSignals = matchedRules.length + unmetRules.length + (missingCoreCondition ? 1 : 0);
  const rawScore =
    status === "ineligible"
      ? Math.max(10, Math.round((matchedRules.length / Math.max(1, totalSignals)) * 45))
      : status === "undetermined"
      ? 25
      : status === "potential"
      ? Math.min(79, Math.max(45, Math.round(45 + (matchedRules.length / Math.max(1, totalSignals)) * 34)))
      : Math.min(98, Math.round(70 + (matchedRules.length / Math.max(1, totalSignals + 1)) * 28));

  // Clear human-readable match explanation
  let matchSummary = "";
  if (status === "eligible") {
    matchSummary = hi
      ? `${matchedRules.length} प्रमुख मानदंड पूरे हुए (${matchedRules
          .slice(0, 2)
          .join("; ")})। आवेदन करने से पहले शेष दस्तावेजी शर्तों की पुष्टि करें।`
      : `Matched ${matchedRules.length} primary criteria (${matchedRules
          .slice(0, 2)
          .join("; ")}). Confirm the remaining documentary requirements before applying.`;
  } else if (status === "potential") {
    matchSummary = hi
      ? `कोई अयोग्य करने वाला नियम नहीं मिला (${matchedRules.length} मानदंड पूरे), पर पूर्ण पात्रता पुष्टि के लिए अतिरिक्त प्रोफ़ाइल विवरण आवश्यक हैं।`
      : `No disqualifying rules found (${matchedRules.length} matched), but additional profile details are needed to confirm full eligibility.`;
  } else if (status === "ineligible") {
    matchSummary = hi
      ? `${unmetRules.length} पुष्ट आवश्यकता पूरी नहीं हुई: ${unmetRules[0]}`
      : `Does not meet ${unmetRules.length} confirmed requirement${
          unmetRules.length === 1 ? "" : "s"
        }: ${unmetRules[0]}`;
  } else {
    matchSummary = hi
      ? scheme.verification_status === "unverified"
        ? "योजना का विवरण वर्तमान में असत्यापित है; यहां विश्वसनीय पात्रता तय नहीं की जा सकती।"
        : "इस योजना का विश्वसनीय मूल्यांकन करने के लिए पर्याप्त व्यक्तिगत, व्यवसाय या वित्तीय विवरण नहीं दिए गए।"
      : scheme.verification_status === "unverified"
      ? "Scheme details are currently unverified; eligibility cannot be reliably determined here."
      : "Not enough personal, occupation, or financial details were provided to evaluate this scheme reliably.";
  }

  return {
    scheme: locScheme,
    status,
    score: rawScore,
    matchSummary,
    matchedRules,
    verifyConditions: verifyConditions.slice(0, 6),
    unmetRules,
    requiredDocuments: locScheme.required_documents,
    verificationSource: {
      sourceName: locScheme.official_source,
      officialUrl: scheme.official_url,
      governmentLevel: scheme.government_level,
      verificationStatus: scheme.verification_status,
      lastVerifiedDate: scheme.last_verified_date,
    },
  };
}

export function evaluateAllSchemes(
  schemes: Scheme[],
  input: EligibilityInput,
  language: SupportedLanguage = "en"
): EligibilityResult[] {
  const results = schemes.map((s) => evaluateSchemeEligibility(s, input, language));
  const rankOrder: Record<EligibilityResult["status"], number> = {
    eligible: 0,
    potential: 1,
    undetermined: 2,
    ineligible: 3,
  };
  return results.sort((a, b) => {
    const orderDiff = rankOrder[a.status] - rankOrder[b.status];
    if (orderDiff !== 0) return orderDiff;
    if (input.target_category && input.target_category !== "All") {
      const aMatch = a.scheme.category === input.target_category ? 1 : 0;
      const bMatch = b.scheme.category === input.target_category ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
    }
    return b.score - a.score;
  });
}
