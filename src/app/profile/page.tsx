"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Lock, Save, Trash2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { User, UserProfile } from "@/lib/types";
import {
  EDUCATION_OPTIONS,
  OCCUPATION_OPTIONS,
  SOCIAL_CATEGORY_OPTIONS,
} from "@/lib/constants/categories";
import {
  INDIAN_STATES_AND_UTS,
  getDistrictsForState,
} from "@/lib/constants/geography";

export default function ProfilePage() {
  const { user, profile, authLoading } = useApp();

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-slate-600">
        Loading your profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <div className="rounded-2xl border border-blue-100 bg-white p-8 shadow-sm space-y-4">
          <h1 className="text-2xl font-bold text-[#0F2744]">
            Personalized Citizen Profile
          </h1>
          <p className="text-sm text-slate-600">
            Sign in or create a free account to save your profile, get automatic dashboard matches, and manage data exports. You can also browse schemes or check eligibility without an account.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/auth/login"
              className="rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF]"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register"
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#0F2744] hover:bg-slate-50"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ProfileEditor
      key={profile?.updated_at || user.id}
      user={user}
      profile={profile}
    />
  );
}

function ProfileEditor({
  user,
  profile,
}: {
  user: User;
  profile: UserProfile | null;
}) {
  const router = useRouter();
  const { refreshAuth, notify } = useApp();

  const [age, setAge] = useState(
    profile?.age !== null && profile?.age !== undefined ? String(profile.age) : ""
  );
  const [gender, setGender] = useState(profile?.gender || "");
  const [state, setState] = useState(profile?.state || "");
  const [district, setDistrict] = useState(profile?.district || "");
  const [residenceType, setResidenceType] = useState(profile?.residence_type || "");
  const [occupation, setOccupation] = useState(profile?.occupation || "");
  const [educationLevel, setEducationLevel] = useState(
    profile?.education_level || ""
  );
  const [annualIncome, setAnnualIncome] = useState(
    profile?.annual_income_inr !== null && profile?.annual_income_inr !== undefined
      ? String(profile.annual_income_inr)
      : ""
  );
  const [socialCategory, setSocialCategory] = useState(
    profile?.social_category || ""
  );
  const [hasDisability, setHasDisability] = useState(
    Boolean(profile?.has_disability)
  );
  const [disabilityPct, setDisabilityPct] = useState(
    profile?.disability_percentage !== null &&
      profile?.disability_percentage !== undefined
      ? String(profile.disability_percentage)
      : ""
  );
  const [isStudent, setIsStudent] = useState(Boolean(profile?.is_student));
  const [isFarmer, setIsFarmer] = useState(Boolean(profile?.is_farmer));
  const [isEntrepreneur, setIsEntrepreneur] = useState(
    Boolean(profile?.is_entrepreneur)
  );
  const [householdNote, setHouseholdNote] = useState(
    profile?.household_context_note || ""
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const districts = getDistrictsForState(state);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age: age.trim() !== "" ? Number(age) : null,
          gender,
          state,
          district,
          residence_type: residenceType,
          occupation,
          education_level: educationLevel,
          annual_income_inr:
            annualIncome.trim() !== "" ? Number(annualIncome) : null,
          social_category: socialCategory,
          has_disability: hasDisability,
          disability_percentage:
            hasDisability && disabilityPct.trim() !== ""
              ? Number(disabilityPct)
              : null,
          is_student: isStudent,
          is_farmer: isFarmer,
          is_entrepreneur: isEntrepreneur,
          household_context_note: householdNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Unable to update profile.", "error");
        return;
      }
      await refreshAuth();
      notify("Profile saved! Dashboard recommendations updated.", "success");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    const confirmed = window.confirm(
      "Permanently delete your GovtConnect account, profile, saved schemes, applications, and reminders? This cannot be undone."
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      if (res.ok) {
        await refreshAuth();
        notify("Account and personal data permanently deleted.", "info");
        router.push("/");
      } else {
        notify("Unable to delete account.", "error");
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0F2744]">
            Personalized Citizen Profile
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Signed in as <strong>{user.full_name}</strong> ({user.email}) • Role:{" "}
            <span className="uppercase font-mono text-xs">{user.role}</span>
          </p>
        </div>
        <Link
          href="/dashboard"
          className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"
        >
          View Matched Benefits →
        </Link>
      </div>

      <form
        onSubmit={saveProfile}
        className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8 shadow-sm space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Age (Years)
            </label>
            <input
              type="number"
              min={0}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Gender
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              State / UT
            </label>
            <select
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setDistrict("");
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select State/UT</option>
              {INDIAN_STATES_AND_UTS.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              District
            </label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select District</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Area Type
            </label>
            <select
              value={residenceType}
              onChange={(e) => setResidenceType(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select</option>
              <option value="rural">Rural</option>
              <option value="urban">Urban</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Occupation
            </label>
            <select
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select</option>
              {OCCUPATION_OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Education Level
            </label>
            <select
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select</option>
              {EDUCATION_OPTIONS.map((ed) => (
                <option key={ed} value={ed}>
                  {ed}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Annual Household Income (₹)
            </label>
            <input
              type="number"
              min={0}
              step={5000}
              value={annualIncome}
              onChange={(e) => setAnnualIncome(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Social Category
            </label>
            <select
              value={socialCategory}
              onChange={(e) => setSocialCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select</option>
              {SOCIAL_CATEGORY_OPTIONS.map((sc) => (
                <option key={sc} value={sc}>
                  {sc}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-2">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isStudent}
              onChange={(e) => setIsStudent(e.target.checked)}
            />
            Student
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isFarmer}
              onChange={(e) => setIsFarmer(e.target.checked)}
            />
            Farmer / Bargadar
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isEntrepreneur}
              onChange={(e) => setIsEntrepreneur(e.target.checked)}
            />
            Entrepreneur / SHG
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={hasDisability}
              onChange={(e) => setHasDisability(e.target.checked)}
            />
            Person with Disability
          </label>
          {hasDisability && (
            <input
              type="number"
              min={0}
              max={100}
              value={disabilityPct}
              onChange={(e) => setDisabilityPct(e.target.value)}
              placeholder="Disability %"
              className="w-32 rounded-lg border border-slate-200 px-3 py-1 text-sm"
            />
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0F2744] mb-1">
            Optional Household Context Note (Encrypted at rest with AES-256-GCM — Do NOT enter Aadhaar/PAN/Bank IDs)
          </label>
          <textarea
            rows={2}
            value={householdNote}
            onChange={(e) => setHouseholdNote(e.target.value)}
            placeholder="e.g., Looking for postgraduate scholarships or family health insurance..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>

      {/* Privacy, Consent, Data Export & Account Deletion */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-[#0F2744] flex items-center gap-2">
          <Lock className="h-5 w-5 text-blue-700" />
          Privacy Controls, Data Export & Account Deletion
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Consent recorded:{" "}
          <strong>
            {user.consent_accepted_at
              ? new Date(user.consent_accepted_at).toLocaleString()
              : "Active"}
          </strong>
          . Your sensitive profile notes are encrypted before database storage. You may export all stored account data as JSON or permanently delete your account below.
        </p>

        <div className="flex flex-wrap gap-3">
          <a
            href="/api/account"
            download="govtconnect-data-export.json"
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100"
          >
            <Download className="h-4 w-4" />
            Export My Data (JSON)
          </a>

          <button
            type="button"
            disabled={deleting}
            onClick={handleDeleteAccount}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            {deleting ? "Deleting..." : "Permanently Delete Account"}
          </button>
        </div>
      </section>
    </div>
  );
}
