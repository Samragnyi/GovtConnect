import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import {
  buildSuggestedReminders,
  discoverMissedBenefits,
  getLifeStageRecommendations,
} from "@/lib/citizen-assistance";
import {
  getProfile,
  listApplications,
  listReminders,
  listSavedSchemes,
  listSchemes,
  listServiceCenters,
} from "@/lib/db";
import { evaluateAllSchemes } from "@/lib/eligibility";

import type { SupportedLanguage } from "@/lib/i18n";
import { localizeServiceCenter } from "@/lib/locales/helpers";

export async function GET(request: Request) {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const rawLang = searchParams.get("lang");
  const { user } = auth;
  const language: SupportedLanguage =
    rawLang === "en" || rawLang === "hi" || rawLang === "bn"
      ? rawLang
      : user.preferred_language === "hi" || user.preferred_language === "bn"
      ? (user.preferred_language as SupportedLanguage)
      : "en";

  const profile = getProfile(user.id);
  const allSchemes = listSchemes();
  const saved = listSavedSchemes(user.id);
  const applications = listApplications(user.id);
  const reminders = listReminders(user.id);
  const centers = listServiceCenters(
    profile.state ? { state: profile.state } : undefined
  );

  const evaluations = evaluateAllSchemes(
    allSchemes,
    {
      age: profile.age,
      gender: user.optional_data_consent ? profile.gender : "",
      marital_status: user.optional_data_consent ? profile.marital_status : "",
      state: profile.state,
      district: profile.district,
      residence_type: profile.residence_type,
      occupation: profile.occupation,
      education_level: profile.education_level,
      annual_income_inr: profile.annual_income_inr,
      income_category: profile.income_category,
      social_category: user.optional_data_consent ? profile.social_category : "",
      has_disability: user.optional_data_consent ? profile.has_disability : false,
      disability_percentage: user.optional_data_consent
        ? profile.disability_percentage
        : null,
      is_student: profile.is_student,
      is_farmer: profile.is_farmer,
      is_entrepreneur: profile.is_entrepreneur,
    },
    language
  );

  const savedIds = saved.map((s) => s.scheme_id);
  const missedBenefits = discoverMissedBenefits(
    evaluations,
    savedIds,
    applications,
    6,
    language
  );
  const lifeStageRecommendations = getLifeStageRecommendations(
    {
      age: profile.age,
      isStudent: profile.is_student,
      isFarmer: profile.is_farmer,
      isEntrepreneur: profile.is_entrepreneur,
      hasDisability: user.optional_data_consent ? profile.has_disability : false,
      gender: user.optional_data_consent ? profile.gender : "",
      residenceType: profile.residence_type,
    },
    allSchemes
  );
  const suggestedReminders = buildSuggestedReminders(
    profile,
    evaluations,
    reminders,
    savedIds,
    language
  );

  const rawCenters =
    centers.length > 0 ? centers.slice(0, 3) : listServiceCenters().slice(0, 3);

  return NextResponse.json({
    lifeStageRecommendations,
    missedBenefits: missedBenefits.map((m) => ({
      scheme_id: m.evaluation.scheme.scheme_id,
      slug: m.evaluation.scheme.slug,
      name: m.evaluation.scheme.name,
      score: m.evaluation.score,
      status: m.evaluation.status,
      priorityReason: m.priorityReason,
      nextStepLabel: m.nextStepLabel,
      checklistHref: m.checklistHref,
    })),
    suggestedReminders,
    recommendedCenters: rawCenters.map((c) => localizeServiceCenter(c, language)),
  });
}
