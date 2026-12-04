import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Bookmark,
  ClipboardCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import {
  getProfile,
  listApplications,
  listReminders,
  listSavedSchemes,
  listSchemes,
} from "@/lib/db";
import { evaluateAllSchemes } from "@/lib/eligibility";
import { SchemeCard } from "@/components/SchemeCard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-blue-100 bg-white p-8 shadow-sm space-y-4">
          <h1 className="text-2xl font-bold text-[#0F2744]">
            Personalized Benefits Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Sign in to view schemes matched to your personal profile, saved bookmarks, active applications, and upcoming deadline reminders.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/auth/login"
              className="rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
            >
              Sign In
            </Link>
            <Link
              href="/eligibility"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#0F2744] hover:bg-slate-50"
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
  const unreadReminders = reminders.filter((r) => !r.is_read);

  const profileFields = [
    profile.age !== null,
    Boolean(profile.gender),
    Boolean(profile.state),
    Boolean(profile.occupation),
    profile.annual_income_inr !== null,
    Boolean(profile.education_level),
  ];
  const completeness = Math.round(
    (profileFields.filter(Boolean).length / profileFields.length) * 100
  );

  const evaluations = evaluateAllSchemes(allSchemes, {
    age: profile.age,
    gender: profile.gender,
    state: profile.state,
    district: profile.district,
    residence_type: profile.residence_type,
    occupation: profile.occupation,
    education_level: profile.education_level,
    annual_income_inr: profile.annual_income_inr,
    social_category: profile.social_category,
    has_disability: profile.has_disability,
    disability_percentage: profile.disability_percentage,
    is_student: profile.is_student,
    is_farmer: profile.is_farmer,
    is_entrepreneur: profile.is_entrepreneur,
  });

  const matched = evaluations.filter((e) => e.status === "eligible");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0F2744]">
            Welcome, {user.full_name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Personalized overview based on your profile ({profile.state || "State not set"}
            {profile.district ? `, ${profile.district}` : ""}).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50"
          >
            <UserCheck className="h-4 w-4 text-blue-700" />
            Edit Profile ({completeness}%)
          </Link>
          <Link
            href="/eligibility"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
          >
            <Sparkles className="h-4 w-4" />
            Re-run Eligibility Checker
          </Link>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Matched Schemes</p>
          <p className="mt-1 text-3xl font-bold text-[#1D4ED8]">{matched.length}</p>
          <p className="mt-1 text-xs text-slate-600">Based on current profile rules</p>
        </div>
        <Link
          href="/saved"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-300"
        >
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
            <Bookmark className="h-3.5 w-3.5 text-blue-700" /> Saved Schemes
          </p>
          <p className="mt-1 text-3xl font-bold text-[#0F2744]">{saved.length}</p>
          <p className="mt-1 text-xs text-blue-700 font-medium">View saved list →</p>
        </Link>
        <Link
          href="/applications"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-300"
        >
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
            <ClipboardCheck className="h-3.5 w-3.5 text-emerald-700" /> Tracked Applications
          </p>
          <p className="mt-1 text-3xl font-bold text-[#0F2744]">{applications.length}</p>
          <p className="mt-1 text-xs text-blue-700 font-medium">Manage progress →</p>
        </Link>
        <Link
          href="/notifications"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-300"
        >
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
            <Bell className="h-3.5 w-3.5 text-amber-600" /> Active Reminders
          </p>
          <p className="mt-1 text-3xl font-bold text-[#0F2744]">{unreadReminders.length}</p>
          <p className="mt-1 text-xs text-blue-700 font-medium">Open reminders →</p>
        </Link>
      </div>

      {/* Matched Benefits Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#0F2744]">
              Recommended Schemes for Your Profile
            </h2>
            <p className="text-xs text-slate-600">
              Showing schemes where your profile attributes satisfy primary eligibility checks. Always confirm additional conditions on the detail page.
            </p>
          </div>
          <Link
            href="/eligibility"
            className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
          >
            Full rule breakdown <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {matched.slice(0, 6).map((res) => (
            <SchemeCard
              key={res.scheme.scheme_id}
              scheme={res.scheme}
              matchBadge={{
                label: `Likely Eligible (${res.score}%)`,
                tone: "eligible",
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
