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
  localizeApiMessage,
  localizeDistrictName,
  localizeOption,
  localizeStateName,
} from "@/lib/locales/helpers";
import {
  computeAgeFromDob,
  containsSensitiveGovernmentId,
  formatMobileDisplay,
} from "@/lib/validation";

function localizeRole(role: string, language: SupportedLanguage): string {
  const key = role.toLowerCase();
  if (key === "citizen") {
    return language === "hi" ? "नागरिक" : language === "bn" ? "নাগরিক" : "CITIZEN";
  }
  if (key === "admin") {
    return language === "hi" ? "प्रशासक" : language === "bn" ? "অ্যাডমিন" : "ADMIN";
  }
  if (key === "verifier") {
    return language === "hi" ? "सत्यापनकर्ता" : language === "bn" ? "যাচাইকারী" : "VERIFIER";
  }
  return role.toUpperCase();
}

export default function ProfilePage() {
  const { user, profile, authLoading, authError, language, refreshAuth } =
    useApp();
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-slate-600">
        {pick(
          "Loading your profile...",
          "आपकी प्रोफ़ाइल लोड हो रही है...",
          "আপনার প্রোফাইল লোড হচ্ছে..."
        )}
      </div>
    );
  }

  if (authError && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <div className="rounded-xl border border-amber-200 bg-white p-8 space-y-4">
          <h1 className="font-display text-xl font-bold text-[#0F2744]">
            {pick(
              "Unable to Load Your Profile",
              "आपकी प्रोफ़ाइल लोड नहीं हो सकी",
              "আপনার প্রোফাইল লোড করা যায়নি"
            )}
          </h1>
          <p className="text-sm text-slate-600">{authError}</p>
          <button
            type="button"
            onClick={() => void refreshAuth()}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] cursor-pointer"
          >
            {pick("Retry", "पुनः प्रयास करें", "আবার চেষ্টা করুন")}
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
            {pick(
              "Personalized Citizen Profile",
              "व्यक्तिगत नागरिक प्रोफ़ाइल",
              "ব্যক্তিগত নাগরিক প্রোফাইল"
            )}
          </h1>
          <p className="text-sm text-slate-600">
            {pick(
              "Sign in or create a free account to save your profile, get automatic dashboard matches, and manage consent or data exports.",
              "अपनी प्रोफ़ाइल सहेजने, स्वचालित डैशबोर्ड सुझाव पाने और सहमति या डेटा एक्सपोर्ट प्रबंधित करने के लिए साइन इन करें या निःशुल्क खाता बनाएं।",
              "আপনার প্রোফাইল সংরক্ষণ করতে, স্বয়ংক্রিয় ড্যাশবোর্ড মিল পেতে এবং সম্মতি বা ডেটা এক্সপোর্ট পরিচালনা করতে সাইন ইন করুন বা বিনামূল্যে অ্যাকাউন্ট তৈরি করুন।"
            )}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/auth/login"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D]"
            >
              {pick("Sign In", "साइन इन करें", "সাইন ইন করুন")}
            </Link>
            <Link
              href="/auth/register"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#0F2744] hover:bg-slate-50"
            >
              {pick("Create Account", "खाता बनाएं", "অ্যাকাউন্ট তৈরি করুন")}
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
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;
  const selectLabel = pick("Select", "चुनें", "নির্বাচন করুন");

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
        pick(
          "Do not store Aadhaar numbers or sensitive ID numbers in profile notes.",
          "प्रोफ़ाइल नोट में आधार नंबर या संवेदनशील पहचान संख्या दर्ज न करें।",
          "প্রোফাইল নোটে আধার নম্বর বা সংবেদনশীল পরিচয় নম্বর সংরক্ষণ করবেন না।"
        ),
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
        notify(
          data.error
            ? localizeApiMessage(data.error, language)
            : pick(
                "Unable to update profile.",
                "प्रोफ़ाइल अपडेट नहीं हो सकी।",
                "প্রোফাইল আপডেট করা যায়নি।"
              ),
          "error"
        );
        return;
      }
      setLanguage(preferredLanguage);
      await refreshAuth();
      notify(
        preferredLanguage === "hi"
          ? "प्रोफ़ाइल सहेजी गई! डैशबोर्ड सुझाव अपडेट हो गए।"
          : preferredLanguage === "bn"
          ? "প্রোফাইল সংরক্ষিত হয়েছে! ড্যাশবোর্ড সুপারিশ আপডেট করা হয়েছে।"
          : "Profile saved! Dashboard recommendations updated.",
        "success"
      );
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
        notify(
          data.error
            ? localizeApiMessage(data.error, language)
            : pick(
                "Unable to update privacy preferences.",
                "गोपनीयता प्राथमिकताएं अपडेट नहीं हो सकीं।",
                "গোপনীয়তা পছন্দসমূহ আপডেট করা যায়নি।"
              ),
          "error"
        );
        return;
      }
      setLanguage(preferredLanguage);
      await refreshAuth();
      notify(
        preferredLanguage === "hi"
          ? "सहमति और भाषा प्राथमिकताएं अपडेट हो गईं।"
          : preferredLanguage === "bn"
          ? "সম্মতি ও ভাষার পছন্দ আপডেট হয়েছে।"
          : "Consent and language preferences updated.",
        "success"
      );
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
        notify(
          pick(
            "Account and personal data permanently deleted.",
            "खाता और व्यक्तिगत डेटा स्थायी रूप से हटा दिया गया।",
            "অ্যাকাউন্ট এবং ব্যক্তিগত তথ্য স্থায়ীভাবে মুছে ফেলা হয়েছে।"
          ),
          "info"
        );
        router.push("/");
      } else {
        notify(
          pick(
            "Unable to delete account.",
            "खाता हटाया नहीं जा सका।",
            "অ্যাকাউন্ট মুছে ফেলা যায়নি।"
          ),
          "error"
        );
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

  const localeTag =
    language === "hi" ? "hi-IN" : language === "bn" ? "bn-IN" : "en-IN";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2744]">
            {pick(
              "Personalized Citizen Profile",
              "व्यक्तिगत नागरिक प्रोफ़ाइल",
              "ব্যক্তিগত নাগরিক প্রোফাইল"
            )}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {pick("Signed in as", "साइन इन:", "সাইন ইন করেছেন:")}{" "}
            <strong>{user.full_name}</strong>
            {contactSummary ? ` (${contactSummary})` : ""} ·{" "}
            {pick("Role:", "भूमिका:", "ভূমিকা:")}{" "}
            <span className="uppercase font-mono text-xs">
              {localizeRole(user.role, language)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/onboarding?edit=1"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#1D4ED8]" />
            {pick(
              "Guided Setup Wizard",
              "मार्गदर्शित सेटअप विज़ार्ड",
              "নির্দেশিত সেটআপ উইজার্ড"
            )}
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[40px] items-center rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap shrink-0"
          >
            {pick(
              "View Matched Benefits →",
              "मिलान किए गए लाभ देखें →",
              "মিলে যাওয়া সুবিধা দেখুন →"
            )}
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
              {pick(
                "Date of Birth (Optional)",
                "जन्म तिथि (वैकल्पिक)",
                "জন্ম তারিখ (ঐচ্ছিক)"
              )}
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
              {pick("Age (Years)", "आयु (वर्षों में)", "বয়স (বছর)")}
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
              {pick("Gender (Optional)", "लिंग (वैकल्पिक)", "লিঙ্গ (ঐচ্ছিক)")}
            </label>
            <select
              id="prof-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">{selectLabel}</option>
              <option value="female">
                {localizeOption("gender", "female", language)}
              </option>
              <option value="male">
                {localizeOption("gender", "male", language)}
              </option>
              <option value="other">
                {localizeOption("gender", "other", language)}
              </option>
              <option value="prefer_not_to_say">
                {localizeOption("gender", "prefer_not_to_say", language)}
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-state"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              {pick(
                "State / UT",
                "राज्य / केंद्र शासित प्रदेश",
                "রাজ্য / কেন্দ্রশাসিত অঞ্চল"
              )}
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
              <option value="">
                {pick(
                  "Select State/UT",
                  "राज्य / केंद्र शासित प्रदेश चुनें",
                  "রাজ্য / অঞ্চল নির্বাচন করুন"
                )}
              </option>
              {INDIAN_STATES_AND_UTS.map((s) => (
                <option key={s.code} value={s.name}>
                  {localizeStateName(s.name, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-district"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              {pick("District", "जिला", "জেলা")}
            </label>
            <select
              id="prof-district"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">
                {pick("Select District", "जिला चुनें", "জেলা নির্বাচন করুন")}
              </option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {localizeDistrictName(d, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-residence"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              {pick("Area Type", "क्षेत्र का प्रकार", "এলাকার ধরন")}
            </label>
            <select
              id="prof-residence"
              value={residenceType}
              onChange={(e) => setResidenceType(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">{selectLabel}</option>
              <option value="rural">
                {pick("Rural", "ग्रामीण", "গ্রামীণ")}
              </option>
              <option value="urban">
                {pick("Urban", "शहरी", "শহরাঞ্চল")}
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-occupation"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              {pick("Occupation", "व्यवसाय", "পেশা")}
            </label>
            <select
              id="prof-occupation"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">{selectLabel}</option>
              {OCCUPATION_OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {localizeOption("occupation", o, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-education"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              {pick("Education Level", "शिक्षा स्तर", "শিক্ষাগত স্তর")}
            </label>
            <select
              id="prof-education"
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">{selectLabel}</option>
              {EDUCATION_OPTIONS.map((ed) => (
                <option key={ed} value={ed}>
                  {localizeOption("education", ed, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-marital"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              {pick(
                "Marital Status (Optional)",
                "वैवाहिक स्थिति (वैकल्पिक)",
                "বৈবাহিক অবস্থা (ঐচ্ছিক)"
              )}
            </label>
            <select
              id="prof-marital"
              value={maritalStatus}
              onChange={(e) => setMaritalStatus(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {MARITAL_STATUS_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {language === "en"
                    ? m.label
                    : localizeOption("maritalStatus", m.value, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-income-range"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              {pick(
                "Annual Income Range",
                "वार्षिक आय वर्ग",
                "বার্ষিক আয়ের সীমা"
              )}
            </label>
            <select
              id="prof-income-range"
              value={incomeRange}
              onChange={(e) => handleIncomeRangeChange(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {INCOME_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {language === "en"
                    ? opt.label
                    : localizeOption("incomeRange", opt.value, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-income"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              {pick(
                "Annual Household Income (₹)",
                "वार्षिक पारिवारिक आय (₹)",
                "বার্ষিক পারিবারিক আয় (₹)"
              )}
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
              {pick(
                "Income / Ration Category",
                "आय / राशन श्रेणी",
                "আয় / রেশন শ্রেণি"
              )}
            </label>
            <select
              id="prof-income-cat"
              value={incomeCategory}
              onChange={(e) => setIncomeCategory(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {INCOME_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {language === "en"
                    ? opt.label
                    : localizeOption("incomeCategory", opt.value, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-social"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              {pick(
                "Social Category (Optional)",
                "सामाजिक श्रेणी (वैकल्पिक)",
                "সামাজিক শ্রেণি (ঐচ্ছিক)"
              )}
            </label>
            <select
              id="prof-social"
              value={socialCategory}
              onChange={(e) => setSocialCategory(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">{selectLabel}</option>
              {SOCIAL_CATEGORY_OPTIONS.map((sc) => (
                <option key={sc} value={sc}>
                  {localizeOption("socialCategory", sc, language)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prof-language"
              className="block text-xs font-semibold text-[#0F2744] mb-1"
            >
              {pick("Preferred Language", "पसंदीदा भाषा", "পছন্দের ভাষা")}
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
            {pick("Student", "विद्यार्थी", "শিক্ষার্থী")}
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isFarmer}
              onChange={(e) => setIsFarmer(e.target.checked)}
            />
            {pick("Farmer / Bargadar", "किसान / बटाईदार", "কৃষক / বর্গাদার")}
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isEntrepreneur}
              onChange={(e) => setIsEntrepreneur(e.target.checked)}
            />
            {pick(
              "Entrepreneur / SHG",
              "उद्यमी / स्वयं सहायता समूह",
              "উদ্যোক্তা / স্বনির্ভর গোষ্ঠী"
            )}
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={hasDisability}
              onChange={(e) => setHasDisability(e.target.checked)}
            />
            {pick(
              "Person with Disability",
              "दिव्यांगजन",
              "বিশেষভাবে সক্ষম ব্যক্তি"
            )}
          </label>
          {hasDisability && (
            <input
              type="number"
              min={0}
              max={100}
              value={disabilityPct}
              onChange={(e) => setDisabilityPct(e.target.value)}
              placeholder={pick("Disability %", "दिव्यांगता %", "প্রতিবন্ধকতা %")}
              className="w-32 rounded-lg border border-slate-200 px-3 py-1 text-sm tabular-nums"
            />
          )}
        </div>

        <div>
          <label
            htmlFor="prof-note"
            className="block text-xs font-semibold text-[#0F2744] mb-1"
          >
            {pick(
              "Optional Household Context Note (Encrypted at rest with AES-256-GCM — Do NOT enter Aadhaar/PAN/Bank IDs)",
              "वैकल्पिक पारिवारिक संदर्भ नोट (AES-256-GCM से एन्क्रिप्टेड — आधार/पैन/बैंक विवरण दर्ज न करें)",
              "ঐচ্ছিক পারিবারিক নোট (AES-256-GCM দ্বারা এনক্রিপ্টেড — আধার/প্যান/ব্যাংক নম্বর লিখবেন না)"
            )}
          </label>
          <textarea
            id="prof-note"
            rows={2}
            value={householdNote}
            onChange={(e) => setHouseholdNote(e.target.value)}
            placeholder={pick(
              "e.g., Looking for postgraduate scholarships or family health insurance...",
              "जैसे: स्नातकोत्तर छात्रवृत्ति या परिवार स्वास्थ्य बीमा की तलाश...",
              "যেমন: স্নাতকোত্তর বৃত্তি বা পারিবারিক স্বাস্থ্য বীমা খুঁজছি..."
            )}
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
            {saving
              ? pick("Saving...", "सहेजा जा रहा है...", "সংরক্ষণ হচ্ছে...")
              : pick("Save Profile", "प्रोफ़ाइल सहेजें", "প্রোফাইল সংরক্ষণ করুন")}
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
          {pick(
            "Privacy Controls, Consent Management & Account Deletion",
            "गोपनीयता नियंत्रण, सहमति प्रबंधन और खाता हटाना",
            "গোপনীয়তা নিয়ন্ত্রণ, সম্মতি পরিচালনা ও অ্যাকাউন্ট মুছে ফেলা"
          )}
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          {pick(
            "Privacy Policy & Terms consent recorded:",
            "गोपनीयता नीति और शर्तों की सहमति दर्ज:",
            "গোপনীয়তা নীতি ও শর্তাবলীর সম্মতি নথিভুক্ত:"
          )}{" "}
          <strong className="font-mono">
            {user.consent_accepted_at
              ? new Date(user.consent_accepted_at).toLocaleString(localeTag)
              : pick("Active", "सक्रिय", "সক্রিয়")}
          </strong>
          .{" "}
          {pick(
            "Your sensitive profile notes are encrypted before database storage. You control optional demographic matching, JSON exports, and permanent account deletion below.",
            "आपके संवेदनशील प्रोफ़ाइल नोट डेटाबेस में सहेजने से पहले एन्क्रिप्ट किए जाते हैं। आप नीचे से वैकल्पिक जनसांख्यिकीय मिलान, JSON एक्सपोर्ट और स्थायी खाता हटाना नियंत्रित कर सकते हैं।",
            "আপনার সংবেদনশীল প্রোফাইল নোটগুলি ডেটাবেসে সংরক্ষণের আগে এনক্রিপ্ট করা হয়। আপনি নিচে থেকে ঐচ্ছিক তথ্য মেলানো, JSON এক্সপোর্ট এবং স্থায়ীভাবে অ্যাকাউন্ট মুছে ফেলা নিয়ন্ত্রণ করতে পারেন।"
          )}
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
              <strong>
                {pick(
                  "Optional Demographic Matching Consent:",
                  "वैकल्पिक जनसांख्यिकीय मिलान सहमति:",
                  "ঐচ্ছিক তথ্য মেলানোর সম্মতি:"
                )}
              </strong>{" "}
              {pick(
                "Allow GovtConnect to include optional attributes (gender, marital status, social category, disability status) when ranking eligible schemes on your dashboard.",
                "अपने डैशबोर्ड पर पात्र योजनाओं की रैंकिंग करते समय GovtConnect को वैकल्पिक विवरण (लिंग, वैवाहिक स्थिति, सामाजिक श्रेणी, दिव्यांगता स्थिति) शामिल करने की अनुमति दें।",
                "আপনার ড্যাশবোর্ডে যোগ্য প্রকল্পের তালিকা তৈরি করার সময় GovtConnect-কে ঐচ্ছিক তথ্য (লিঙ্গ, বৈবাহিক অবস্থা, সামাজিক শ্রেণি, প্রতিবন্ধকতার অবস্থা) ব্যবহার করার অনুমতি দিন।"
              )}
            </span>
          </label>
          <button
            type="button"
            disabled={savingConsent}
            onClick={saveConsentPreferences}
            className="inline-flex min-h-[40px] items-center rounded-lg border border-[#0F2744] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            {savingConsent
              ? pick("Updating...", "अपडेट हो रहा है...", "আপডেট হচ্ছে...")
              : pick(
                  "Save Consent Preferences",
                  "सहमति प्राथमिकताएं सहेजें",
                  "সম্মতির পছন্দ সংরক্ষণ করুন"
                )}
          </button>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href="/api/account"
            download="govtconnect-data-export.json"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors"
          >
            <Download className="h-4 w-4" />
            {pick(
              "Export My Data (JSON)",
              "मेरा डेटा एक्सपोर्ट करें (JSON)",
              "আমার ডেটা এক্সপোর্ট করুন (JSON)"
            )}
          </a>

          {!confirmDeleteOpen && (
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              {pick(
                "Permanently Delete Account",
                "खाता स्थायी रूप से हटाएं",
                "অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলুন"
              )}
            </button>
          )}
        </div>

        {confirmDeleteOpen && (
          <div
            role="alertdialog"
            aria-labelledby="delete-confirm-title"
            className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-3"
          >
            <p
              id="delete-confirm-title"
              className="text-xs font-semibold text-red-900"
            >
              {pick(
                "Permanently delete your GovtConnect account, profile, saved schemes, tracked applications, and reminders? This action cannot be undone.",
                "क्या आप अपना GovtConnect खाता, प्रोफ़ाइल, सहेजी गई योजनाएं, ट्रैक किए गए आवेदन और रिमाइंडर स्थायी रूप से हटाना चाहते हैं? यह क्रिया पूर्ववत नहीं की जा सकती।",
                "আপনার GovtConnect অ্যাকাউন্ট, প্রোফাইল, সংরক্ষিত প্রকল্প, ট্র্যাক করা আবেদন এবং রিমাইন্ডার স্থায়ীভাবে মুছে ফেলতে চান? এই কাজটি আর ফিরিয়ে আনা যাবে না।"
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting
                  ? pick("Deleting...", "हटाया जा रहा है...", "মুছে ফেলা হচ্ছে...")
                  : pick(
                      "Yes, Permanently Delete My Account",
                      "हाँ, मेरा खाता स्थायी रूप से हटाएं",
                      "হ্যাঁ, আমার অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলুন"
                    )}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {pick("Cancel", "रद्द करें", "বাতিল করুন")}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
