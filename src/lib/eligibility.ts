import { INCOME_RANGE_OPTIONS } from "@/lib/constants/categories";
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

function resolveEffectiveIncome(input: EligibilityInput): {
  amount: number | null;
  sourceLabel: string;
} {
  if (
    input.annual_income_inr !== null &&
    !Number.isNaN(input.annual_income_inr)
  ) {
    return {
      amount: input.annual_income_inr,
      sourceLabel: `₹${input.annual_income_inr.toLocaleString("en-IN")}/year`,
    };
  }
  if (input.annual_income_range) {
    const matched = INCOME_RANGE_OPTIONS.find(
      (opt) => opt.value === input.annual_income_range
    );
    if (matched && matched.midpointInr !== null) {
      return {
        amount: matched.midpointInr,
        sourceLabel: matched.label,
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
  input: EligibilityInput
): EligibilityResult {
  const matchedRules: string[] = [];
  const verifyConditions: string[] = [];
  const unmetRules: string[] = [];
  let missingCoreCondition = false;

  const { amount: effectiveIncome, sourceLabel: incomeLabel } =
    resolveEffectiveIncome(input);
  const providedSignals = countProvidedSignals(input);
  const specific = input.scheme_specific || {};

  // 1. State / Geographic / Rural-Urban Coverage
  if (scheme.state_coverage === "All India") {
    matchedRules.push("Central / Pan-India coverage applies nationwide");
  } else if (!input.state) {
    missingCoreCondition = true;
    verifyConditions.push(
      `Requires residency in ${scheme.state_coverage} (state not yet specified)`
    );
  } else if (
    input.state.toLowerCase() === scheme.state_coverage.toLowerCase()
  ) {
    matchedRules.push(`State residency matches ${scheme.state_coverage}`);
  } else {
    unmetRules.push(
      `Restricted to ${scheme.state_coverage} residents (entered state: ${input.state})`
    );
  }

  if (
    scheme.district_coverage &&
    !scheme.district_coverage.toLowerCase().startsWith("all")
  ) {
    if (!input.district) {
      missingCoreCondition = true;
      verifyConditions.push(
        `District-specific coverage (${scheme.district_coverage}) — select your district to confirm availability`
      );
    } else if (
      scheme.district_coverage
        .toLowerCase()
        .includes(input.district.toLowerCase())
    ) {
      matchedRules.push(`District ${input.district} falls under scheme coverage`);
    } else {
      unmetRules.push(
        `Limited to ${scheme.district_coverage} (entered district: ${input.district})`
      );
    }
  }

  if (scheme.scheme_id === "WB-KOL-MUNICIPAL-SKILL-016") {
    if (input.residence_type === "rural") {
      unmetRules.push(
        "Targeted at urban Self-Help Groups and urban street vendors (entered Rural area)"
      );
    } else if (input.residence_type === "urban") {
      matchedRules.push("Urban area type matches municipal livelihood criteria");
    } else {
      missingCoreCondition = true;
      verifyConditions.push("Confirm whether you reside in an urban municipal ward");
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
        `Age requirement: ${scheme.min_age ?? "0"} to ${
          scheme.max_age ?? "no upper limit"
        } years (age not provided)`
      );
    } else {
      const minOk = scheme.min_age === null || input.age >= scheme.min_age;
      const maxOk = scheme.max_age === null || input.age <= scheme.max_age;
      if (minOk && maxOk) {
        matchedRules.push(
          `Age ${input.age} fits ${scheme.min_age ?? "0"}–${
            scheme.max_age ?? "any"
          } years`
        );
      } else {
        unmetRules.push(
          `Age ${input.age} is outside scheme range (${
            scheme.min_age ?? "0"
          }–${scheme.max_age ?? "no upper limit"} years)`
        );
      }
    }
  } else {
    matchedRules.push("No fixed minimum or maximum age cutoff");
  }

  if (isVayaVandanaSenior) {
    matchedRules.push(
      "Age 70+ qualifies under the PM-JAY Vaya Vandana senior citizen pathway"
    );
  }

  // 3. Gender Requirement
  if (scheme.gender_requirement !== "Any") {
    if (!input.gender || input.gender === "prefer_not_to_say") {
      missingCoreCondition = true;
      verifyConditions.push(
        `Targeted exclusively at ${scheme.gender_requirement} applicants (gender not disclosed)`
      );
    } else if (
      input.gender.toLowerCase() === scheme.gender_requirement.toLowerCase()
    ) {
      matchedRules.push(`Gender matches (${scheme.gender_requirement})`);
    } else {
      unmetRules.push(
        `Restricted to ${scheme.gender_requirement} applicants (entered: ${input.gender})`
      );
    }
  }

  // 4. Financial Information & Economic Category
  if (scheme.income_limit_inr !== null) {
    if (effectiveIncome === null) {
      missingCoreCondition = true;
      verifyConditions.push(
        `Annual family income ceiling: up to ₹${scheme.income_limit_inr.toLocaleString(
          "en-IN"
        )}/year (income not provided)`
      );
    } else if (effectiveIncome <= scheme.income_limit_inr) {
      matchedRules.push(
        `Income (${incomeLabel}) is within the ₹${scheme.income_limit_inr.toLocaleString(
          "en-IN"
        )}/year ceiling`
      );
    } else {
      unmetRules.push(
        `Income (${incomeLabel}) exceeds the ₹${scheme.income_limit_inr.toLocaleString(
          "en-IN"
        )}/year limit`
      );
    }
  } else if (scheme.income_requirement_text.toLowerCase().includes("bpl")) {
    if (input.income_category === "BPL" || input.income_category === "AAY") {
      matchedRules.push(`Economic category (${input.income_category}) aligns with BPL criteria`);
    } else if (input.income_category === "APL" && specific.bpl_or_secc_listed !== "yes") {
      unmetRules.push(
        "Requires official State BPL / SECC inclusion (entered APL household)"
      );
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        `Requires BPL / SECC inclusion (${scheme.income_requirement_text})`
      );
    }
  }

  // BPL / SECC check if explicitly answered in Step 4
  const requiresSeccOrBpl = scheme.other_eligibility.some(
    (c) => c.toLowerCase().includes("secc") || c.toLowerCase().includes("bpl")
  );
  if (requiresSeccOrBpl && !isVayaVandanaSenior) {
    if (specific.bpl_or_secc_listed === "yes") {
      matchedRules.push("Confirmed inclusion in SECC / BPL beneficiary records");
    } else if (specific.bpl_or_secc_listed === "no") {
      if (scheme.scheme_id === "IN-NSAP-IGNOAPS-010") {
        unmetRules.push("Requires household listing in State BPL / SECC database");
      } else {
        verifyConditions.push(
          "Household not listed in SECC-2011; verify state-specific extensions or Vaya Vandana (70+)"
        );
      }
    } else if (input.income_category !== "BPL" && input.income_category !== "AAY") {
      missingCoreCondition = true;
      verifyConditions.push("Confirm whether your household appears in SECC-2011 / BPL list");
    }
  }

  // 5. Employment, Occupation, Student, Farmer & Entrepreneur Checks
  const empStatus = (input.employment_status || "").toLowerCase();
  const occLower = input.occupation.toLowerCase();
  const reqOcc = scheme.occupation_requirement.toLowerCase();

  // Permanent Govt/PSU exclusion (e.g., Lakshmir Bhandar)
  if (reqOcc.includes("except permanent govt")) {
    if (empStatus === "employed_govt") {
      unmetRules.push(
        "Permanent Government / PSU salaried employees are excluded from this scheme"
      );
    } else if (empStatus || input.occupation) {
      matchedRules.push("Not in excluded permanent Government/PSU salaried service");
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        "Confirm applicant is not a permanent Government / PSU salaried employee"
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
        `Occupation / activity matches target group (${scheme.occupation_requirement})`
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
        `Requires occupation or status: ${scheme.occupation_requirement}`
      );
    } else {
      unmetRules.push(
        `Scheme is restricted to ${scheme.occupation_requirement} (entered profile does not match)`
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
        `Education requirement: ${scheme.education_requirement}`
      );
    } else if (eduReq.includes("class 11") || eduReq.includes("higher secondary")) {
      if (userEduRank !== null && userEduRank >= 3) {
        matchedRules.push(`Education level (${input.education_level}) meets Class 11+ / higher study requirement`);
      } else {
        unmetRules.push(
          `Requires Class 11–12 or higher enrollment (entered: ${input.education_level})`
        );
      }
    } else if (eduReq.includes("class 10")) {
      if (userEduRank !== null && userEduRank >= 2) {
        matchedRules.push(`Education level (${input.education_level}) meets Class 10+ scope`);
      } else {
        unmetRules.push(
          `Requires Class 10 onwards enrollment (entered: ${input.education_level})`
        );
      }
    } else if (eduReq.includes("class viii") || eduReq.includes("class 8")) {
      if (userEduRank !== null && userEduRank >= 2) {
        matchedRules.push(`Education level (${input.education_level}) aligns with Class VIII+ requirement`);
      } else {
        unmetRules.push(
          `Requires enrollment in Class VIII–XII or college/vocational course (entered: ${input.education_level})`
        );
      }
    } else if (eduReq.includes("class 5")) {
      if (userEduRank !== null && userEduRank >= 1) {
        matchedRules.push(`Education level (${input.education_level}) satisfies skill course entry norms`);
      } else {
        verifyConditions.push(`Confirm job-role schooling norm (${scheme.education_requirement})`);
      }
    } else {
      matchedRules.push(`Education background noted (${input.education_level})`);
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
        `Matches reserved/scholarship sub-scheme category (${userSoc || (input.income_category === "EWS" ? "EWS" : "40%+ PwD")})`
      );
    } else if (!userSoc || userSoc === "Prefer not to specify") {
      missingCoreCondition = true;
      verifyConditions.push(
        `Social category / scholarship stream required (${scheme.social_category_requirement})`
      );
    } else {
      unmetRules.push(
        `NSP post-matric sub-schemes require SC, ST, OBC, Minority, EWS, or 40%+ PwD eligibility (entered: ${userSoc})`
      );
    }
  } else if (socReq.includes("enhanced rate for sc/st") && (userSoc.startsWith("SC") || userSoc.startsWith("ST"))) {
    matchedRules.push(`Eligible for enhanced SC/ST transfer tier under ${scheme.name}`);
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
          `Requires 40%+ benchmark disability certificate (entered: ${input.disability_percentage}%)`
        );
      } else if (input.disability_percentage !== null) {
        matchedRules.push(
          `Meets 40%+ benchmark disability requirement (${input.disability_percentage}%)`
        );
      } else {
        matchedRules.push("Disability status indicated (confirm 40%+ UDID medical assessment)");
        verifyConditions.push("Confirm certified disability percentage is 40% or higher via Medical Board");
      }
    } else if (providedSignals < 2) {
      missingCoreCondition = true;
      verifyConditions.push(
        "Requires Person with Disability (40%+ benchmark) status — confirm if applicable"
      );
    } else {
      unmetRules.push(
        `Requires Person with Disability (40%+ benchmark) status`
      );
    }
  } else if (
    input.has_disability &&
    disReqLower.includes("relaxed")
  ) {
    matchedRules.push("Income ceiling relaxation applies for applicants with 40%+ disability");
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
        isMarriageGrant
          ? "Applicant must be unmarried and applying for her first marriage"
          : "Applicant must be unmarried at the time of application"
      );
    } else if (input.marital_status === "unmarried") {
      matchedRules.push("Marital status is Unmarried as required");
    } else {
      unmetRules.push(
        `Scheme requires applicant to be unmarried (entered: ${input.marital_status})`
      );
    }
  }

  // 10. Scheme-Specific Conditions from Step 4
  const requiresCultivableLand = scheme.other_eligibility.some((c) =>
    c.toLowerCase().includes("cultivable land")
  );
  if (requiresCultivableLand) {
    if (specific.cultivable_land_status === "yes") {
      matchedRules.push("Confirmed cultivable land / recorded Bargadar / Patta holding");
    } else if (specific.cultivable_land_status === "no") {
      unmetRules.push(
        "Requires cultivable land recorded in RoR/land records or valid Bargadar/Patta status"
      );
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        "Confirm cultivable land ownership or Bargadar/Patta record in land registry"
      );
    }
  }

  const requiresNoPuccaHouse = scheme.other_eligibility.some((c) =>
    c.toLowerCase().includes("pucca house")
  );
  if (requiresNoPuccaHouse) {
    if (specific.pucca_house_ownership === "no") {
      matchedRules.push("Confirmed family does not currently own a pucca house");
    } else if (specific.pucca_house_ownership === "yes") {
      unmetRules.push(
        "PMAY excludes households that already own a pucca house anywhere in India"
      );
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        "Confirm beneficiary household does not already own a pucca house"
      );
    }
  }

  if (scheme.scheme_id === "WB-KOL-MUNICIPAL-SKILL-016") {
    if (specific.urban_shg_or_vendor === "yes") {
      matchedRules.push("Confirmed active urban SHG membership or street vendor ID");
    } else if (specific.urban_shg_or_vendor === "no") {
      unmetRules.push(
        "Requires active membership in a registered urban SHG or street vendor ID"
      );
    } else {
      missingCoreCondition = true;
      verifyConditions.push(
        "Confirm active registered urban SHG membership or urban street vendor registration"
      );
    }
  }

  // Append remaining documentary / portal conditions from the scheme record
  for (const cond of scheme.other_eligibility) {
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

    if (!alreadyCovered && !verifyConditions.includes(cond)) {
      verifyConditions.push(cond);
    }
  }

  if (scheme.verification_status === "unverified") {
    verifyConditions.unshift(
      "Official scheme terms are marked Unverified in GovtConnect — confirm directly with the administering department."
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
    matchSummary = `Matched ${matchedRules.length} primary criteria (${matchedRules
      .slice(0, 2)
      .join("; ")}). Confirm the remaining documentary requirements before applying.`;
  } else if (status === "potential") {
    matchSummary = `No disqualifying rules found (${matchedRules.length} matched), but additional profile details are needed to confirm full eligibility.`;
  } else if (status === "ineligible") {
    matchSummary = `Does not meet ${unmetRules.length} confirmed requirement${
      unmetRules.length === 1 ? "" : "s"
    }: ${unmetRules[0]}`;
  } else {
    matchSummary =
      scheme.verification_status === "unverified"
        ? "Scheme details are currently unverified; eligibility cannot be reliably determined here."
        : "Not enough personal, occupation, or financial details were provided to evaluate this scheme reliably.";
  }

  return {
    scheme,
    status,
    score: rawScore,
    matchSummary,
    matchedRules,
    verifyConditions: verifyConditions.slice(0, 6),
    unmetRules,
    requiredDocuments: scheme.required_documents,
    verificationSource: {
      sourceName: scheme.official_source,
      officialUrl: scheme.official_url,
      governmentLevel: scheme.government_level,
      verificationStatus: scheme.verification_status,
      lastVerifiedDate: scheme.last_verified_date,
    },
  };
}

export function evaluateAllSchemes(
  schemes: Scheme[],
  input: EligibilityInput
): EligibilityResult[] {
  const results = schemes.map((s) => evaluateSchemeEligibility(s, input));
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
