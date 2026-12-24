"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Info,
  ShieldCheck,
  SkipForward,
} from "lucide-react";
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
import {
  localizeApiMessage,
  localizeDistrictName,
  localizeOption,
  localizeStateName,
} from "@/lib/locales/helpers";
import { computeAgeFromDob, containsSensitiveGovernmentId } from "@/lib/validation";

const HI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

function localizeDigits(input: string | number, language: string): string {
  const s = String(input);
  if (language === "hi") {
    return s.replace(/\d/g, (d) => HI_DIGITS[Number(d)]);
  }
  if (language === "bn") {
    return s.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
  }
  return s;
}

export function ProfileSetupWizard({
  user,
  profile,
}: {
  user: User;
  profile: UserProfile | null;
}) {
  const router = useRouter();
  const { language, ui, refreshAuth, notify } = useApp();
  const p = ui.dashboard;
  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  const stepLabels = [
    p.wizStepBasic,
    p.wizStepPersonal,
    p.wizStepFinancial,
    p.wizStepEligibility,
    p.wizStepSummary,
  ] as const;

  const [step, setStep] = useState<number>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Step 1: Basic Info
  const [dateOfBirth, setDateOfBirth] = useState(profile?.date_of_birth || "");
  const [age, setAge] = useState(
    profile?.age !== null && profile?.age !== undefined ? String(profile.age) : ""
  );
  const [state, setState] = useState(profile?.state || "");
  const [district, setDistrict] = useState(profile?.district || "");
  const [residenceType, setResidenceType] = useState<"" | "rural" | "urban">(
    profile?.residence_type || ""
  );

  // Step 2: Personal Profile
  const [gender, setGender] = useState<
    "" | "female" | "male" | "other" | "prefer_not_to_say"
  >(profile?.gender || "");
  const [occupation, setOccupation] = useState(profile?.occupation || "");
  const [educationLevel, setEducationLevel] = useState(
    profile?.education_level || ""
  );
  const [maritalStatus, setMaritalStatus] = useState(
    profile?.marital_status || ""
  );

  // Step 3: Financial Information
  const [incomeRange, setIncomeRange] = useState(profile?.income_range || "");
  const [annualIncome, setAnnualIncome] = useState(
    profile?.annual_income_inr !== null && profile?.annual_income_inr !== undefined
      ? String(profile.annual_income_inr)
      : ""
  );
  const [incomeCategory, setIncomeCategory] = useState(
    profile?.income_category || ""
  );

  // Step 4: Additional Eligibility Indicators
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

  const districts = useMemo(() => getDistrictsForState(state), [state]);

  function handleDobChange(nextDob: string) {
    setDateOfBirth(nextDob);
    const derived = computeAgeFromDob(nextDob);
    if (derived !== null) {
      setAge(String(derived));
    }
  }

  function handleOccupationChange(nextOcc: string) {
    setOccupation(nextOcc);
    if (nextOcc === "Student") setIsStudent(true);
    if (nextOcc === "Farmer / Agricultural Worker") setIsFarmer(true);
    if (nextOcc === "Self-Employed / Small Business") setIsEntrepreneur(true);
  }

  function handleIncomeRangeChange(nextRange: string) {
    setIncomeRange(nextRange);
    const matched = INCOME_RANGE_OPTIONS.find((opt) => opt.value === nextRange);
    if (matched && matched.midpointInr !== null && !annualIncome.trim()) {
      setAnnualIncome(String(matched.midpointInr));
    }
  }

  async function persistProgress(markCompleted: boolean): Promise<boolean> {
    setError("");

    if (age.trim() !== "") {
      const numAge = Number(age);
      if (Number.isNaN(numAge) || numAge < 0 || numAge > 120) {
        setError(
          pick(
            "Age must be between 0 and 120 years.",
            "आयु 0 से 120 वर्ष के बीच होनी चाहिए।",
            "বয়স ০ থেকে ১২০ বছরের মধ্যে হতে হবে।"
          )
        );
        return false;
      }
    }

    if (annualIncome.trim() !== "") {
      const numInc = Number(annualIncome);
      if (Number.isNaN(numInc) || numInc < 0) {
        setError(p.wizErrNegativeIncome);
        return false;
      }
    }

    if (hasDisability && disabilityPct.trim() !== "") {
      const numPct = Number(disabilityPct);
      if (Number.isNaN(numPct) || numPct < 0 || numPct > 100) {
        setError(
          pick(
            "Disability percentage must be between 0 and 100.",
            "दिव्यांगता प्रतिशत 0 से 100 के बीच होना चाहिए।",
            "প্রতিবন্ধকতার শতাংশ ০ থেকে ১০০-এর মধ্যে হতে হবে।"
          )
        );
        return false;
      }
    }

    if (containsSensitiveGovernmentId(householdNote)) {
      setError(p.wizErrSensitiveId);
      return false;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          date_of_birth: dateOfBirth,
          age: age.trim() !== "" ? Number(age) : null,
          state,
          district,
          residence_type: residenceType,
          gender,
          occupation,
          education_level: educationLevel,
          marital_status: maritalStatus,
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
          ...(markCompleted ? { onboarding_completed: true } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error
            ? localizeApiMessage(data.error, language)
            : p.wizErrSaveProfile
        );
        return false;
      }
      const authState = await refreshAuth();
      if (!authState.ok || !authState.user) {
        setError(p.wizErrVerifySession);
        return false;
      }
      return true;
    } catch {
      setError(p.wizErrNetworkSave);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleNextStep() {
    const ok = await persistProgress(false);
    if (ok) {
      setStep((s) => Math.min(5, s + 1));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleSkipStep() {
    setError("");
    setStep((s) => Math.min(5, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSkipAllToDashboard() {
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ onboarding_completed: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error
            ? localizeApiMessage(data.error, language)
            : p.wizErrSkipStatus
        );
        return;
      }
      const authState = await refreshAuth();
      if (!authState.ok || !authState.user) {
        setError(p.wizErrVerifySession);
        return;
      }
      notify(
        pick(
          "Setup skipped. Welcome to GovtConnect!",
          "सेटअप छोड़ा गया। GovtConnect में आपका स्वागत है!",
          "সেটআপ এড়িয়ে যাওয়া হয়েছে। GovtConnect-এ স্বাগতম!"
        ),
        "info"
      );
      router.refresh();
      router.replace("/");
    } catch {
      setError(p.wizErrNetworkSkip);
    } finally {
      setSaving(false);
    }
  }

  async function handleFinishWizard() {
    const ok = await persistProgress(true);
    if (ok) {
      notify(
        pick(
          "Profile setup complete! Welcome to GovtConnect.",
          "प्रोफ़ाइल सेटअप पूरा हुआ! GovtConnect में आपका स्वागत है।",
          "প্রোফাইল সেটআপ সম্পূর্ণ হয়েছে! GovtConnect-এ স্বাগতম।"
        ),
        "success"
      );
      router.refresh();
      router.replace("/");
    }
  }

  const completedAttributeCount = [
    age.trim() !== "" || dateOfBirth !== "",
    state !== "",
    residenceType !== "",
    gender !== "",
    occupation !== "",
    educationLevel !== "",
    incomeRange !== "" || annualIncome.trim() !== "",
    socialCategory !== "",
  ].filter(Boolean).length;

  const completionPercent = Math.round((completedAttributeCount / 8) * 100);
  const notSpecifiedLabel = pick(
    "Not specified",
    "निर्दिष्ट नहीं",
    "উল্লেখ করা হয়নি"
  );
  const notSetLabel = pick("Not set", "सेट नहीं", "সেট করা হয়নি");
  const skippedLabel = pick("Skipped", "छोड़ा गया", "এড়িয়ে যাওয়া হয়েছে");
  const editLabel = pick("Edit", "संपादित करें", "সম্পাদনা");
  const firstName = user.full_name.split(" ")[0] || user.full_name;

  const selectedIncomeRangeOpt = INCOME_RANGE_OPTIONS.find(
    (opt) => opt.value === incomeRange
  );
  const selectedIncomeRangeLabel = selectedIncomeRangeOpt
    ? language === "en"
      ? selectedIncomeRangeOpt.label
      : localizeOption("incomeRange", selectedIncomeRangeOpt.value, language)
    : notSpecifiedLabel;

  const selectedIncomeCategoryOpt = INCOME_CATEGORY_OPTIONS.find(
    (opt) => opt.value === incomeCategory
  );
  const selectedIncomeCategoryLabel = selectedIncomeCategoryOpt
    ? language === "en"
      ? selectedIncomeCategoryOpt.label
      : localizeOption(
          "incomeCategory",
          selectedIncomeCategoryOpt.value,
          language
        )
    : notSpecifiedLabel;

  const selectedMaritalOpt = MARITAL_STATUS_OPTIONS.find(
    (opt) => opt.value === maritalStatus
  );
  const selectedMaritalLabel = selectedMaritalOpt
    ? language === "en"
      ? selectedMaritalOpt.label
      : localizeOption("maritalStatus", selectedMaritalOpt.value, language)
    : notSpecifiedLabel;

  const localizedResidence =
    residenceType === "rural"
      ? pick("Rural", "ग्रामीण", "গ্রামীণ")
      : residenceType === "urban"
      ? pick("Urban", "शहरी", "শহরাঞ্চল")
      : "";

  const localizedGender = gender
    ? localizeOption("gender", gender, language)
    : skippedLabel;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10 space-y-6">
      {/* Header + Skip All */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1D4ED8]">
            {pick(
              "Guided Citizen Profile Setup",
              "मार्गदर्शित नागरिक प्रोफ़ाइल सेटअप",
              "নির্দেশিত নাগরিক প্রোফাইল সেটআপ"
            )}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744] mt-1">
            {p.wizTitleTemplate.replace("{{name}}", firstName)}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{p.wizSubtitle}</p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSkipAllToDashboard}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          {p.wizSkipToHome}
        </button>
      </div>

      {/* Stepper */}
      <nav
        aria-label={p.wizStepsAria}
        className="rounded-xl border border-slate-200 bg-white p-4"
      >
        <ol className="grid grid-cols-5 gap-2">
          {stepLabels.map((label, idx) => {
            const stepNum = idx + 1;
            const isCurrent = step === stepNum;
            const isDone = step > stepNum;
            return (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => setStep(stepNum)}
                  className={`w-full flex flex-col items-center gap-1 rounded-lg px-1.5 py-2 text-center transition-colors cursor-pointer ${
                    isCurrent
                      ? "bg-[#F5F9FF] border border-blue-200 text-[#1D4ED8]"
                      : isDone
                      ? "text-emerald-700 hover:bg-slate-50"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                      isCurrent
                        ? "bg-[#1D4ED8] text-white"
                        : isDone
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {isDone ? "✓" : localizeDigits(stepNum, language)}
                  </span>
                  <span className="text-[11px] font-semibold truncate max-w-full">
                    {label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* Main Step Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        {/* STEP 1: BASIC INFORMATION */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F2744]">
                {p.wizStep1Heading}
              </h2>
              <p className="text-xs text-slate-600 mt-1">{p.wizStep1Desc}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="wiz-dob"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  {p.wizDobLabel}
                </label>
                <input
                  id="wiz-dob"
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  value={dateOfBirth}
                  onChange={(e) => handleDobChange(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2744]"
                />
                <p className="mt-1 text-[11px] text-slate-500">{p.wizDobHint}</p>
              </div>

              <div>
                <label
                  htmlFor="wiz-age"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  {p.wizAgeLabel}
                </label>
                <input
                  id="wiz-age"
                  type="number"
                  min={0}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder={p.wizAgePlaceholder}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2744]"
                />
              </div>

              <div>
                <label
                  htmlFor="wiz-state"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  {p.wizStateLabel}
                </label>
                <select
                  id="wiz-state"
                  value={state}
                  onChange={(e) => {
                    setState(e.target.value);
                    setDistrict("");
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  <option value="">
                    {pick(
                      "Select State / UT",
                      "राज्य / केंद्र शासित प्रदेश चुनें",
                      "রাজ্য / কেন্দ্রশাসিত অঞ্চল বেছে নিন"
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
                  htmlFor="wiz-district"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  {p.wizDistrictLabel}
                </label>
                <select
                  id="wiz-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  disabled={!state}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744] disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">
                    {state ? p.wizSelectDistrict : p.wizChooseStateFirst}
                  </option>
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {localizeDistrictName(d, language)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#0F2744] mb-2">
                {p.wizLocationTypeLabel}
              </span>
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                {(
                  [
                    { value: "rural", label: p.wizRuralLabel },
                    { value: "urban", label: p.wizUrbanLabel },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setResidenceType(opt.value)}
                    aria-pressed={residenceType === opt.value}
                    className={`min-h-[44px] rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      residenceType === opt.value
                        ? "border-[#1D4ED8] bg-[#F5F9FF] text-[#1D4ED8]"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {p.wizLocationHint}
              </p>
            </div>
          </div>
        )}

        {/* STEP 2: PERSONAL PROFILE */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F2744]">
                {p.wizStep2Heading}
              </h2>
              <p className="text-xs text-slate-600 mt-1">{p.wizStep2Desc}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="wiz-gender"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  {p.wizGenderLabel}
                </label>
                <select
                  id="wiz-gender"
                  value={gender}
                  onChange={(e) =>
                    setGender(
                      e.target.value as
                        | ""
                        | "female"
                        | "male"
                        | "other"
                        | "prefer_not_to_say"
                    )
                  }
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  <option value="">
                    {pick(
                      "Prefer not to specify / Skip",
                      "बताना नहीं चाहते / छोड़ें",
                      "উল্লেখ করতে চাই না / এড়িয়ে যান"
                    )}
                  </option>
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
                <p className="mt-1 text-[11px] text-slate-600 flex items-start gap-1">
                  <Info className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] mt-0.5" />
                  <span>{p.wizWhyGender}</span>
                </p>
              </div>

              <div>
                <label
                  htmlFor="wiz-occupation"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  {p.wizOccupationLabel}
                </label>
                <select
                  id="wiz-occupation"
                  value={occupation}
                  onChange={(e) => handleOccupationChange(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  <option value="">
                    {pick(
                      "Select occupation",
                      "व्यवसाय चुनें",
                      "পেশা বেছে নিন"
                    )}
                  </option>
                  {OCCUPATION_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {localizeOption("occupation", o, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wiz-education"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  {p.wizEducationLabel}
                </label>
                <select
                  id="wiz-education"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  <option value="">
                    {pick(
                      "Select education level",
                      "शिक्षा स्तर चुनें",
                      "শিক্ষাগত স্তর বেছে নিন"
                    )}
                  </option>
                  {EDUCATION_OPTIONS.map((ed) => (
                    <option key={ed} value={ed}>
                      {localizeOption("education", ed, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wiz-marital"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  {p.wizMaritalLabel}
                </label>
                <select
                  id="wiz-marital"
                  value={maritalStatus}
                  onChange={(e) => setMaritalStatus(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  {MARITAL_STATUS_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {language === "en"
                        ? m.label
                        : localizeOption("maritalStatus", m.value, language)}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-600 flex items-start gap-1">
                  <Info className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] mt-0.5" />
                  <span>{p.wizWhyMarital}</span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: FINANCIAL INFORMATION */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F2744]">
                {p.wizStep3Heading}
              </h2>
              <p className="text-xs text-slate-600 mt-1">{p.wizStep3Desc}</p>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="wiz-income-range"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  {p.wizIncomeRangeLabel}
                </label>
                <select
                  id="wiz-income-range"
                  value={incomeRange}
                  onChange={(e) => handleIncomeRangeChange(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="wiz-annual-income"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    {p.wizApproxIncomeLabel}
                  </label>
                  <input
                    id="wiz-annual-income"
                    type="number"
                    min={0}
                    step={5000}
                    value={annualIncome}
                    onChange={(e) => setAnnualIncome(e.target.value)}
                    placeholder={p.wizApproxIncomePlaceholder}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2744] tabular-nums"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    {p.wizApproxIncomeHint}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="wiz-income-cat"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    {p.wizIncomeCategoryLabel}
                  </label>
                  <select
                    id="wiz-income-cat"
                    value={incomeCategory}
                    onChange={(e) => setIncomeCategory(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                  >
                    {INCOME_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {language === "en"
                          ? opt.label
                          : localizeOption(
                              "incomeCategory",
                              opt.value,
                              language
                            )}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-slate-600 flex items-start gap-1">
                    <Info className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] mt-0.5" />
                    <span>{p.wizWhyIncomeCategory}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: ADDITIONAL ELIGIBILITY INFORMATION */}
        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F2744]">
                {p.wizStep4Heading}
              </h2>
              <p className="text-xs text-slate-600 mt-1">{p.wizStep4Desc}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="wiz-social"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  {p.wizSocialCategoryLabel}
                </label>
                <select
                  id="wiz-social"
                  value={socialCategory}
                  onChange={(e) => setSocialCategory(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  <option value="">
                    {pick(
                      "Prefer not to specify / Skip",
                      "बताना नहीं चाहते / छोड़ें",
                      "উল্লেখ করতে চাই না / এড়িয়ে যান"
                    )}
                  </option>
                  {SOCIAL_CATEGORY_OPTIONS.map((sc) => (
                    <option key={sc} value={sc}>
                      {localizeOption("socialCategory", sc, language)}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-600 flex items-start gap-1">
                  <Info className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] mt-0.5" />
                  <span>{p.wizWhySocialCategory}</span>
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 p-3.5 space-y-2.5">
                <label className="flex items-start gap-2.5 text-xs font-semibold text-[#0F2744] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasDisability}
                    onChange={(e) => setHasDisability(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
                  />
                  <span>{p.wizDisabilityCheckbox}</span>
                </label>
                <p className="text-[11px] text-slate-600">
                  {p.wizWhyDisability}
                </p>
                {hasDisability && (
                  <div>
                    <label
                      htmlFor="wiz-disability-pct"
                      className="block text-[11px] font-medium text-[#0F2744] mb-1"
                    >
                      {p.wizDisabilityPctLabel}
                    </label>
                    <input
                      id="wiz-disability-pct"
                      type="number"
                      min={0}
                      max={100}
                      value={disabilityPct}
                      onChange={(e) => setDisabilityPct(e.target.value)}
                      placeholder={p.wizDisabilityPctPlaceholder}
                      className="w-36 min-h-[38px] rounded-lg border border-slate-300 px-3 py-1 text-sm tabular-nums"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="rounded-lg border border-slate-200 p-3.5 flex flex-col gap-1.5 cursor-pointer hover:border-blue-300">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F2744]">
                  <input
                    type="checkbox"
                    checked={isStudent}
                    onChange={(e) => setIsStudent(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
                  />
                  {p.wizStudentLabel}
                </span>
                <span className="text-[11px] text-slate-600">
                  {p.wizStudentDesc}
                </span>
              </label>

              <label className="rounded-lg border border-slate-200 p-3.5 flex flex-col gap-1.5 cursor-pointer hover:border-blue-300">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F2744]">
                  <input
                    type="checkbox"
                    checked={isFarmer}
                    onChange={(e) => setIsFarmer(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
                  />
                  {p.wizFarmerLabel}
                </span>
                <span className="text-[11px] text-slate-600">
                  {p.wizFarmerDesc}
                </span>
              </label>

              <label className="rounded-lg border border-slate-200 p-3.5 flex flex-col gap-1.5 cursor-pointer hover:border-blue-300">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F2744]">
                  <input
                    type="checkbox"
                    checked={isEntrepreneur}
                    onChange={(e) => setIsEntrepreneur(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
                  />
                  {p.wizEntrepreneurLabel}
                </span>
                <span className="text-[11px] text-slate-600">
                  {p.wizEntrepreneurDesc}
                </span>
              </label>
            </div>

            <div>
              <label
                htmlFor="wiz-note"
                className="block text-xs font-semibold text-[#0F2744] mb-1.5"
              >
                {p.wizNoteLabel}
              </label>
              <textarea
                id="wiz-note"
                rows={2}
                value={householdNote}
                onChange={(e) => setHouseholdNote(e.target.value)}
                placeholder={p.wizNotePlaceholder}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F2744]"
              />
            </div>
          </div>
        )}

        {/* STEP 5: COMPLETION SUMMARY */}
        {step === 5 && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2744]">
                  {p.wizSummaryHeading}
                </h2>
                <p className="text-xs text-slate-700 mt-0.5">
                  {p.wizSummarySubtitle.replace(
                    "{{count}}",
                    localizeDigits(completionPercent, language)
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Summary Card 1 */}
              <div className="rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {localizeDigits(1, language)}. {p.wizStepBasic}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" /> {editLabel}
                  </button>
                </div>
                <dl className="text-xs space-y-1 text-slate-700">
                  <div>
                    <dt className="inline text-slate-500">{p.wizSumAgeDob}: </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {age
                        ? `${localizeDigits(age, language)} ${pick("yrs", "वर्ष", "বছর")}`
                        : notSetLabel}
                      {dateOfBirth
                        ? ` (${localizeDigits(dateOfBirth, language)})`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">
                      {p.wizSumLocation}:{" "}
                    </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {state ? localizeStateName(state, language) : notSetLabel}
                      {district
                        ? `, ${localizeDistrictName(district, language)}`
                        : ""}
                      {localizedResidence ? ` (${localizedResidence})` : ""}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Summary Card 2 */}
              <div className="rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {localizeDigits(2, language)}. {p.wizStepPersonal}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" /> {editLabel}
                  </button>
                </div>
                <dl className="text-xs space-y-1 text-slate-700">
                  <div>
                    <dt className="inline text-slate-500">{p.wizSumGender}: </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {localizedGender}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">
                      {p.wizSumOccupation}:{" "}
                    </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {occupation
                        ? localizeOption("occupation", occupation, language)
                        : notSetLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">
                      {p.wizSumEducation}:{" "}
                    </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {educationLevel
                        ? localizeOption("education", educationLevel, language)
                        : notSetLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">
                      {p.wizSumMarital}:{" "}
                    </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {selectedMaritalLabel}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Summary Card 3 */}
              <div className="rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {localizeDigits(3, language)}. {p.wizStepFinancial}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" /> {editLabel}
                  </button>
                </div>
                <dl className="text-xs space-y-1 text-slate-700">
                  <div>
                    <dt className="inline text-slate-500">
                      {p.wizSumIncomeRange}:{" "}
                    </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {selectedIncomeRangeLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">
                      {p.wizSumExactIncome}:{" "}
                    </dt>
                    <dd className="inline font-medium text-[#0F2744] tabular-nums">
                      {annualIncome
                        ? `₹${localizeDigits(Number(annualIncome).toLocaleString("en-IN"), language)}/${pick("yr", "वर्ष", "বছর")}`
                        : notSpecifiedLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">
                      {p.wizSumCategory}:{" "}
                    </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {selectedIncomeCategoryLabel}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Summary Card 4 */}
              <div className="rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {localizeDigits(4, language)}. {p.wizStepEligibility}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" /> {editLabel}
                  </button>
                </div>
                <dl className="text-xs space-y-1 text-slate-700">
                  <div>
                    <dt className="inline text-slate-500">
                      {p.wizSumSocialCategory}:{" "}
                    </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {socialCategory
                        ? localizeOption(
                            "socialCategory",
                            socialCategory,
                            language
                          )
                        : skippedLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">
                      {p.wizSumDisability}:{" "}
                    </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {hasDisability
                        ? `${pick("Yes", "हाँ", "হ্যাঁ")}${
                            disabilityPct
                              ? ` (${localizeDigits(disabilityPct, language)}%)`
                              : ""
                          }`
                        : pick("No", "नहीं", "না")}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">
                      {p.wizSumIndicators}:{" "}
                    </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {[
                        isStudent ? p.wizStudentLabel : null,
                        isFarmer ? p.wizFarmerLabel : null,
                        isEntrepreneur ? p.wizEntrepreneurLabel : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || p.wizSumNoneSelected}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <ShieldCheck className="h-4 w-4 text-[#1D4ED8] shrink-0" />
                <span>{p.wizPrivacyNote}</span>
              </div>
              <Link
                href="/profile"
                className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                {p.wizPrivacySettingsLink}
              </Link>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            {step > 1 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {p.wizPrevStep}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {step < 5 && (
              <>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSkipStep}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {p.wizSkipStep}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleNextStep}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-5 py-2 text-xs font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 cursor-pointer"
                >
                  {saving
                    ? pick("Saving...", "सहेजा जा रहा है...", "সংরক্ষণ হচ্ছে...")
                    : step === 4
                    ? p.wizReviewSummary
                    : p.wizSaveContinue}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            )}

            {step === 5 && (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinishWizard}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0F2744] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#16365D] disabled:opacity-50 cursor-pointer"
              >
                {saving ? p.wizSavingProfile : p.wizCompleteSetup}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
