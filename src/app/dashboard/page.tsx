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
import { DashboardGuestCard } from "@/components/DashboardGuestCard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    return <DashboardGuestCard />;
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
