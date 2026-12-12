import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import {
  getDocumentProgress,
  getProfile,
  listApplications,
  listReminders,
  listSavedSchemes,
  listSchemes,
  listServiceCenters,
} from "@/lib/db";
import { evaluateAllSchemes } from "@/lib/eligibility";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#0F2744]">
            Personalized Benefits Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Sign in to view schemes matched to your personal profile, saved bookmarks, active applications, and upcoming deadline reminders.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/auth/login"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
            >
              Sign In
            </Link>
            <Link
              href="/eligibility"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#0F2744] hover:bg-slate-50"
            >
              Try Guest Eligibility Checker
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const profile = getProfile(user.id);
  const allSchemes = listSchemes();
  const saved = listSavedSchemes(user.id);
  const applications = listApplications(user.id);
  const reminders = listReminders(user.id);
  const serviceCenters = listServiceCenters(
    profile.state ? { state: profile.state } : undefined
  );
  const fallbackCenters =
    serviceCenters.length > 0 ? serviceCenters : listServiceCenters();
  const docProgress = getDocumentProgress(user.id);
  const readyDocsCount = Object.values(docProgress).filter(Boolean).length;

  const profileFields = [
    profile.age !== null || Boolean(profile.date_of_birth),
    Boolean(profile.state),
    Boolean(profile.residence_type),
    Boolean(profile.gender),
    Boolean(profile.occupation),
    Boolean(profile.education_level),
    profile.annual_income_inr !== null || Boolean(profile.income_range),
    Boolean(profile.social_category),
  ];
  const completeness = Math.round(
    (profileFields.filter(Boolean).length / profileFields.length) * 100
  );

  const evaluations = evaluateAllSchemes(allSchemes, {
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
  });

  return (
    <DashboardClient
      user={user}
      profile={profile}
      completeness={completeness}
      evaluations={evaluations}
      allSchemes={allSchemes}
      initialSavedIds={saved.map((s) => s.scheme_id)}
      initialApplications={applications}
      initialReminders={reminders}
      serviceCenters={fallbackCenters}
      readyDocsCount={readyDocsCount}
    />
  );
}
