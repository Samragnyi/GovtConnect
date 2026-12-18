"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Lock, Save, SlidersHorizontal, Trash2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import type { User, UserProfile } from "@/lib/types";
import {
  EDUCATION_OPTIONS,
  INCOME_CATEGORY_OPTIONS,
  INCOME_RANGE_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  OCCUPATION_OPTIONS,
  SOCIAL_CATEGORY_OPTIONS,
} from "@/lib/constants/categories";
import {
  INDIAN_STATES_AND_UTS,
  getDistrictsForState,
} from "@/lib/constants/geography";
import { LANGUAGE_OPTIONS, type SupportedLanguage } from "@/lib/i18n";
import {
  computeAgeFromDob,
  containsSensitiveGovernmentId,
  formatMobileDisplay,
} from "@/lib/validation";

export default function ProfilePage() {
  const { user, profile, authLoading, authError, refreshAuth } = useApp();

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-slate-600">
        Loading your profile...
      </div>
    );
  }

  if (authError && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <div className="rounded-xl border border-amber-200 bg-white p-8 space-y-4">
          <h1 className="font-display text-xl font-bold text-[#0F2744]">
            Unable to Load Your Profile
          </h1>
          <p className="text-sm text-slate-600">{authError}</p>
          <button
            type="button"
            onClick={() => void refreshAuth()}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#0F2744]">
            Personalized Citizen Profile
          </h1>
          <p className="text-sm text-slate-600">
            Sign in or create a free account to save your profile, get automatic dashboard matches, and manage consent or data exports.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/auth/login"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D]"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#0F2744] hover:bg-slate-50"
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
      key={user.id}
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
  const { language, refreshAuth, notify, setLanguage } = useApp();

  const [age, setAge] = useState(
    profile?.age !== null && profile?.age !== undefined ? String(profile.age) : ""
  );
  const [dateOfBirth, setDateOfBirth] = useState(profile?.date_of_birth || "");
  const [gender, setGender] = useState(profile?.gender || "");
  const [maritalStatus, setMaritalStatus] = useState(
    profile?.marital_status || ""
  );
  const [state, setState] = useState(profile?.state || "");
  const [district, setDistrict] = useState(profile?.district || "");
  const [residenceType, setResidenceType] = useState(profile?.residence_type || "");
  const [occupation, setOccupation] = useState(profile?.occupation || "");
  const [educationLevel, setEducationLevel] = useState(
    profile?.education_level || ""
  );
  const [incomeRange, setIncomeRange] = useState(profile?.income_range || "");
  const [annualIncome, setAnnualIncome] = useState(
    profile?.annual_income_inr !== null && profile?.annual_income_inr !== undefined
      ? String(profile.annual_income_inr)
      : ""
  );
  const [incomeCategory, setIncomeCategory] = useState(
    profile?.income_category || ""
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

  // Account & Consent preferences
  const [languageDraft, setLanguageDraft] = useState<{
    base: SupportedLanguage;
    chosen: SupportedLanguage;
  } | null>(null);
  const preferredLanguage =
    languageDraft && languageDraft.base === language
      ? languageDraft.chosen
      : language;
  const [optionalDataConsent, setOptionalDataConsent] = useState(
    Boolean(user.optional_data_consent)
  );
  const [saving, setSaving] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const districts = getDistrictsForState(state);

  function handleDobChange(nextDob: string) {
    setDateOfBirth(nextDob);
    const derived = computeAgeFromDob(nextDob);
    if (derived !== null) {
      setAge(String(derived));
    }
  }

  function handleIncomeRangeChange(nextRange: string) {
    setIncomeRange(nextRange);
    const matched = INCOME_RANGE_OPTIONS.find((opt) => opt.value === nextRange);
    if (matched && matched.midpointInr !== null && !annualIncome.trim()) {
      setAnnualIncome(String(matched.midpointInr));
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (containsSensitiveGovernmentId(householdNote)) {
      notify(
        "Do not store Aadhaar numbers or sensitive ID numbers in profile notes.",
        "error"
      );
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age: age.trim() !== "" ? Number(age) : null,
          date_of_birth: dateOfBirth,
          gender,
          marital_status: maritalStatus,
          state,
          district,
          residence_type: residenceType,
          occupation,
          education_level: educationLevel,
          income_range: incomeRange,
          annual_income_inr:
            annualIncome.trim() !== "" ? Number(annualIncome) : null,
          income_category: incomeCategory,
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
          preferred_language: preferredLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Unable to update profile.", "error");
        return;
      }
      setLanguage(preferredLanguage);
      await refreshAuth();
      notify("Profile saved! Dashboard recommendations updated.", "success");
    } finally {
      setSaving(false);
    }
  }

  async function saveConsentPreferences() {
    setSavingConsent(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferred_language: preferredLanguage,
          optional_data_consent: optionalDataConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Unable to update privacy preferences.", "error");
        return;
      }
      setLanguage(preferredLanguage);
      await refreshAuth();
      notify("Consent and language preferences updated.", "success");
    } finally {
      setSavingConsent(false);
    }
  }

  async function handleDeleteAccount() {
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
      setConfirmDeleteOpen(false);
    }
  }

  const contactSummary = [
    user.email,
    user.mobile_number ? formatMobileDisplay(user.mobile_number) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2744]">
            Personalized Citizen Profile
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Signed in as <strong>{user.full_name}</strong>
            {contactSummary ? ` (${contactSummary})` : ""} · Role:{" "}
            <span className="uppercase font-mono text-xs">{user.role}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/onboarding?edit=1"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#1D4ED8]" />
            Guided Setup Wizard
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap shrink-0"
          >
            View Matched Benefits →
          </Link>
        </div>
      </div>

      <form
        onSubmit={saveProfile}
        className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="prof-dob"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Date of Birth (Optional)
            </label>
            <input
              id="prof-dob"
              type="date"
              max={new Date().toISOString().split("T")[0]}
              value={dateOfBirth}
              onChange={(e) => handleDobChange(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="prof-age"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Age (Years)
            </label>
            <input
              id="prof-age"
              type="number"
              min={0}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="prof-gender"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Gender (Optional)
            </label>
            <select
              id="prof-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-state"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              State / UT
            </label>
            <select
              id="prof-state"
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setDistrict("");
              }}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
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
            <label
              htmlFor="prof-district"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              District
            </label>
            <select
              id="prof-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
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
            <label
              htmlFor="prof-residence"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Area Type
            </label>
            <select
              id="prof-residence"
              value={residenceType}
              onChange={(e) => setResidenceType(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select</option>
              <option value="rural">Rural</option>
              <option value="urban">Urban</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-occupation"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Occupation
            </label>
            <select
              id="prof-occupation"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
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
            <label
              htmlFor="prof-education"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Education Level
            </label>
            <select
              id="prof-education"
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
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
            <label
              htmlFor="prof-marital"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Marital Status (Optional)
            </label>
            <select
              id="prof-marital"
              value={maritalStatus}
              onChange={(e) => setMaritalStatus(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {MARITAL_STATUS_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-income-range"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Annual Income Range
            </label>
            <select
              id="prof-income-range"
              value={incomeRange}
              onChange={(e) => handleIncomeRangeChange(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {INCOME_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-income"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Annual Household Income (₹)
            </label>
            <input
              id="prof-income"
              type="number"
              min={0}
              step={5000}
              value={annualIncome}
              onChange={(e) => setAnnualIncome(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="prof-income-cat"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Income / Ration Category
            </label>
            <select
              id="prof-income-cat"
              value={incomeCategory}
              onChange={(e) => setIncomeCategory(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {INCOME_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-social"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Social Category (Optional)
            </label>
            <select
              id="prof-social"
              value={socialCategory}
              onChange={(e) => setSocialCategory(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select</option>
              {SOCIAL_CATEGORY_OPTIONS.map((sc) => (
                <option key={sc} value={sc}>
                  {sc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-language"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              Preferred Language
            </label>
            <select
              id="prof-language"
              value={preferredLanguage}
              onChange={(e) =>
                setLanguageDraft({
                  base: language,
                  chosen: e.target.value as SupportedLanguage,
                })
              }
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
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
              className="w-32 rounded-lg border border-slate-200 px-3 py-1 text-sm tabular-nums"
            />
          )}
        </div>

        <div>
          <label
            htmlFor="prof-note"
            className="block text-xs font-semibold text-[#0F2744] mb-1"
          >
            Optional Household Context Note (Encrypted at rest with AES-256-GCM — Do NOT enter Aadhaar/PAN/Bank IDs)
          </label>
          <textarea
            id="prof-note"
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
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>

      {/* Privacy, Consent Management, Data Export & Account Deletion */}
      <section
        id="privacy-settings"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-bold text-[#0F2744] flex items-center gap-2">
          <Lock className="h-5 w-5 text-[#1D4ED8]" />
          Privacy Controls, Consent Management & Account Deletion
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Privacy Policy & Terms consent recorded:{" "}
          <strong className="font-mono">
            {user.consent_accepted_at
              ? new Date(user.consent_accepted_at).toLocaleString()
              : "Active"}
          </strong>
          . Your sensitive profile notes are encrypted before database storage. You control optional demographic matching, JSON exports, and permanent account deletion below.
        </p>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-start gap-2.5 text-xs text-[#0F2744] cursor-pointer max-w-xl">
            <input
              type="checkbox"
              checked={optionalDataConsent}
              onChange={(e) => setOptionalDataConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
            />
            <span>
              <strong>Optional Demographic Matching Consent:</strong> Allow GovtConnect to include optional attributes (gender, marital status, social category, disability status) when ranking eligible schemes on your dashboard.
            </span>
          </label>
          <button
            type="button"
            disabled={savingConsent}
            onClick={saveConsentPreferences}
            className="inline-flex min-h-[40px] items-center rounded-lg border border-[#0F2744] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            {savingConsent ? "Updating..." : "Save Consent Preferences"}
          </button>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href="/api/account"
            download="govtconnect-data-export.json"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors"
          >
            <Download className="h-4 w-4" />
            Export My Data (JSON)
          </a>

          {!confirmDeleteOpen && (
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Permanently Delete Account
            </button>
          )}
        </div>

        {confirmDeleteOpen && (
          <div
            role="alertdialog"
            aria-labelledby="delete-confirm-title"
            className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-3"
          >
            <p id="delete-confirm-title" className="text-xs font-semibold text-red-900">
              Permanently delete your GovtConnect account, profile, saved schemes, tracked applications, and reminders? This action cannot be undone.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? "Deleting..." : "Yes, Permanently Delete My Account"}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
