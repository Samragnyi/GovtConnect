import type { EligibilityInput, EligibilityResult, Scheme } from "@/lib/types";

export function evaluateSchemeEligibility(
  scheme: Scheme,
  input: EligibilityInput
): EligibilityResult {
  const matchedRules: string[] = [];
  const verifyConditions: string[] = [];
  const unmetRules: string[] = [];

  // 1. State / Geographic coverage
  if (scheme.state_coverage === "All India") {
    matchedRules.push("Central / Pan-India coverage");
  } else if (!input.state) {
    verifyConditions.push(
      `Requires residency in ${scheme.state_coverage} (state not yet specified)`
    );
  } else if (
    input.state.toLowerCase() === scheme.state_coverage.toLowerCase()
  ) {
    matchedRules.push(`Residency matches ${scheme.state_coverage}`);
  } else {
    unmetRules.push(
      `Restricted to ${scheme.state_coverage} residents (your profile state: ${input.state})`
    );
  }

  // District restriction check if not "All..."
  if (
    scheme.district_coverage &&
    !scheme.district_coverage.toLowerCase().startsWith("all") &&
    input.district
  ) {
    const covered = scheme.district_coverage
      .toLowerCase()
      .includes(input.district.toLowerCase());
    if (covered) {
      matchedRules.push(`District ${input.district} is listed in coverage`);
    } else {
      verifyConditions.push(
        `District coverage is limited (${scheme.district_coverage}); verify availability in ${input.district}`
      );
    }
  }

  // 2. Age requirement
  if (scheme.min_age !== null || scheme.max_age !== null) {
    if (input.age === null || Number.isNaN(input.age)) {
      verifyConditions.push(
        `Age requirement: ${scheme.min_age ?? "No min"} to ${scheme.max_age ?? "No max"} years`
      );
    } else {
      const minOk = scheme.min_age === null || input.age >= scheme.min_age;
      const maxOk = scheme.max_age === null || input.age <= scheme.max_age;
      if (minOk && maxOk) {
        matchedRules.push(
          `Age ${input.age} fits ${scheme.min_age ?? "0"}–${scheme.max_age ?? "any"} years`
        );
      } else {
        unmetRules.push(
          `Age ${input.age} is outside scheme range (${scheme.min_age ?? "0"}–${scheme.max_age ?? "no upper limit"} years)`
        );
      }
    }
  } else {
    matchedRules.push("No strict age restriction");
  }

  // 3. Gender requirement
  if (scheme.gender_requirement !== "Any") {
    if (!input.gender || input.gender === "prefer_not_to_say") {
      verifyConditions.push(
        `Scheme is targeted at ${scheme.gender_requirement} applicants`
      );
    } else if (
      input.gender.toLowerCase() === scheme.gender_requirement.toLowerCase()
    ) {
      matchedRules.push(`Gender matches (${scheme.gender_requirement})`);
    } else {
      unmetRules.push(
        `Restricted to ${scheme.gender_requirement} applicants`
      );
    }
  }

  // 4. Income limit check
  if (scheme.income_limit_inr !== null) {
    if (
      input.annual_income_inr === null ||
      Number.isNaN(input.annual_income_inr)
    ) {
      verifyConditions.push(
        `Income threshold: up to ₹${scheme.income_limit_inr.toLocaleString("en-IN")}/year`
      );
    } else if (input.annual_income_inr <= scheme.income_limit_inr) {
      matchedRules.push(
        `Annual income ₹${input.annual_income_inr.toLocaleString("en-IN")} is within ₹${scheme.income_limit_inr.toLocaleString("en-IN")} ceiling`
      );
    } else {
      unmetRules.push(
        `Annual income ₹${input.annual_income_inr.toLocaleString("en-IN")} exceeds ₹${scheme.income_limit_inr.toLocaleString("en-IN")} limit`
      );
    }
  }

  // 5. Occupation / Student / Farmer / Entrepreneur checks
  const reqOcc = scheme.occupation_requirement.toLowerCase();
  if (reqOcc !== "any" && !reqOcc.startsWith("any (")) {
    const isFarmerMatch =
      reqOcc.includes("farmer") &&
      (input.is_farmer || input.occupation.toLowerCase().includes("farmer"));
    const isStudentMatch =
      reqOcc.includes("student") &&
      (input.is_student || input.occupation.toLowerCase().includes("student"));
    const isUnemployedMatch =
      reqOcc.includes("unemployed") &&
      input.occupation.toLowerCase().includes("unemployed");
    const isBizMatch =
      (reqOcc.includes("self-employed") || reqOcc.includes("business")) &&
      (input.is_entrepreneur ||
        input.occupation.toLowerCase().includes("self-employed") ||
        input.occupation.toLowerCase().includes("business"));

    if (isFarmerMatch || isStudentMatch || isUnemployedMatch || isBizMatch) {
      matchedRules.push(
        `Profile matches target occupation (${scheme.occupation_requirement})`
      );
    } else if (!input.occupation && !input.is_student && !input.is_farmer && !input.is_entrepreneur) {
      verifyConditions.push(
        `Requires occupation/status: ${scheme.occupation_requirement}`
      );
    } else {
      unmetRules.push(
        `Scheme requires occupation/status: ${scheme.occupation_requirement}`
      );
    }
  }

  // 6. Disability requirement check
  if (
    scheme.disability_requirement.toLowerCase().includes("40%") ||
    scheme.category === "disability"
  ) {
    if (input.has_disability) {
      if (
        input.disability_percentage !== null &&
        input.disability_percentage < 40
      ) {
        unmetRules.push(
          `Benchmark disability benefits typically require 40%+ disability (entered: ${input.disability_percentage}%)`
        );
      } else {
        matchedRules.push("Matches Disability Support profile");
      }
    } else {
      unmetRules.push(
        `Requires benchmark disability status (${scheme.disability_requirement})`
      );
    }
  }

  // 7. Category focus bonus or additional rules
  for (const cond of scheme.other_eligibility) {
    verifyConditions.push(cond);
  }

  if (scheme.verification_status === "unverified") {
    verifyConditions.push(
      "This entry is currently marked Unverified — confirm details with your local government office."
    );
  }

  // Final status determination
  let status: EligibilityResult["status"] = "eligible";
  if (unmetRules.length > 0) {
    status = "ineligible";
  } else if (verifyConditions.length > 0 && matchedRules.length <= 2) {
    status = "potential";
  } else if (verifyConditions.length > 0) {
    // Has matched primary quantitative rules, still has documentary/qualitative conditions to verify
    status = "eligible";
  }

  const totalSignals = matchedRules.length + unmetRules.length + 1;
  const rawScore =
    unmetRules.length > 0
      ? Math.max(10, Math.round((matchedRules.length / totalSignals) * 50))
      : Math.min(
          98,
          Math.round(55 + (matchedRules.length / Math.max(1, totalSignals)) * 45)
        );

  return {
    scheme,
    status,
    score: rawScore,
    matchedRules,
    verifyConditions: verifyConditions.slice(0, 4),
    unmetRules,
  };
}

export function evaluateAllSchemes(
  schemes: Scheme[],
  input: EligibilityInput
): EligibilityResult[] {
  const results = schemes.map((s) => evaluateSchemeEligibility(s, input));
  const rankOrder = { eligible: 0, potential: 1, ineligible: 2 };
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
