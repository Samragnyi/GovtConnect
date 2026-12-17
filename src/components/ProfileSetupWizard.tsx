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
import { computeAgeFromDob, containsSensitiveGovernmentId } from "@/lib/validation";

const STEP_LABELS = [
  "Basic Info",
  "Personal",
  "Financial",
  "Eligibility",
  "Summary",
] as const;

export function ProfileSetupWizard({
  user,
  profile,
}: {
  user: User;
  profile: UserProfile | null;
}) {
  const router = useRouter();
  const { refreshAuth, notify } = useApp();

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
        setError("Age must be between 0 and 120 years.");
        return false;
      }
    }

    if (annualIncome.trim() !== "") {
      const numInc = Number(annualIncome);
      if (Number.isNaN(numInc) || numInc < 0) {
        setError("Annual household income cannot be negative.");
        return false;
      }
    }

    if (hasDisability && disabilityPct.trim() !== "") {
      const numPct = Number(disabilityPct);
      if (Number.isNaN(numPct) || numPct < 0 || numPct > 100) {
        setError("Disability percentage must be between 0 and 100.");
        return false;
      }
    }

    if (containsSensitiveGovernmentId(householdNote)) {
      setError(
        "Do not enter Aadhaar numbers, PAN cards, or sensitive ID numbers in notes."
      );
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
        setError(data.error || "Unable to save profile details.");
        return false;
      }
      const authState = await refreshAuth();
      if (!authState.ok || !authState.user) {
        setError("Saved profile, but unable to verify active session. Please retry.");
        return false;
      }
      return true;
    } catch {
      setError("Network error while saving profile details. Please try again.");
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
        setError(data.error || "Unable to update setup status right now.");
        return;
      }
      const authState = await refreshAuth();
      if (!authState.ok || !authState.user) {
        setError("Setup saved, but unable to verify active session. Please retry.");
        return;
      }
      notify("Setup skipped. Welcome to GovtConnect!", "info");
      router.refresh();
      router.replace("/");
    } catch {
      setError("Network error while skipping setup. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleFinishWizard() {
    const ok = await persistProgress(true);
    if (ok) {
      notify("Profile setup complete! Welcome to GovtConnect.", "success");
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

  const selectedIncomeRangeLabel =
    INCOME_RANGE_OPTIONS.find((opt) => opt.value === incomeRange)?.label ||
    "Not specified";
  const selectedIncomeCategoryLabel =
    INCOME_CATEGORY_OPTIONS.find((opt) => opt.value === incomeCategory)?.label ||
    "Not specified";
  const selectedMaritalLabel =
    MARITAL_STATUS_OPTIONS.find((opt) => opt.value === maritalStatus)?.label ||
    "Not specified";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10 space-y-6">
      {/* Header + Skip All */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1D4ED8]">
            Guided Citizen Profile Setup
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744] mt-1">
            Personalize Benefits for {user.full_name.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Share only what you wish—optional fields include explanations and every step can be skipped.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSkipAllToDashboard}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          Skip to Homepage
        </button>
      </div>

      {/* Stepper */}
      <nav aria-label="Profile setup steps" className="rounded-xl border border-slate-200 bg-white p-4">
        <ol className="grid grid-cols-5 gap-2">
          {STEP_LABELS.map((label, idx) => {
            const stepNum = idx + 1;
            const isCurrent = step === stepNum;
            const isDone = step > stepNum;
            return (
              <li key={label}>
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
                    {isDone ? "✓" : stepNum}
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
                Step 1: Basic Information
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Used to match age-bracket schemes and filter Central, State, and District programs.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="wiz-dob"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Date of Birth (Optional)
                </label>
                <input
                  id="wiz-dob"
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  value={dateOfBirth}
                  onChange={(e) => handleDobChange(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2744]"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Automatically calculates your age below, or enter age directly.
                </p>
              </div>

              <div>
                <label
                  htmlFor="wiz-age"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Age (Years)
                </label>
                <input
                  id="wiz-age"
                  type="number"
                  min={0}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 22"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2744]"
                />
              </div>

              <div>
                <label
                  htmlFor="wiz-state"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  State / Union Territory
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
                  <option value="">Select State / UT</option>
                  {INDIAN_STATES_AND_UTS.map((s) => (
                    <option key={s.code} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wiz-district"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  District
                </label>
                <select
                  id="wiz-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  disabled={!state}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744] disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">
                    {state ? "Select District" : "Choose a state first"}
                  </option>
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#0F2744] mb-2">
                Location Type (Rural or Urban)
              </span>
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                {(
                  [
                    { value: "rural", label: "Rural (Gramin)" },
                    { value: "urban", label: "Urban (City / Town)" },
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
                Many housing (PMAY-G vs PMAY-U) and employment programs differ between rural and urban areas.
              </p>
            </div>
          </div>
        )}

        {/* STEP 2: PERSONAL PROFILE */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F2744]">
                Step 2: Personal Profile
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Helps match education scholarships, career skilling, and targeted welfare benefits.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="wiz-gender"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Gender (Optional)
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
                  <option value="">Prefer not to specify / Skip</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
                <p className="mt-1 text-[11px] text-slate-600 flex items-start gap-1">
                  <Info className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] mt-0.5" />
                  <span>
                    Why we ask: Surfaces women-focused schemes (like Kanyashree, Annapurna Bhandar, and maternity aid).
                  </span>
                </p>
              </div>

              <div>
                <label
                  htmlFor="wiz-occupation"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Current Occupation
                </label>
                <select
                  id="wiz-occupation"
                  value={occupation}
                  onChange={(e) => handleOccupationChange(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  <option value="">Select occupation</option>
                  {OCCUPATION_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wiz-education"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Highest / Current Education Level
                </label>
                <select
                  id="wiz-education"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  <option value="">Select education level</option>
                  {EDUCATION_OPTIONS.map((ed) => (
                    <option key={ed} value={ed}>
                      {ed}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wiz-marital"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Marital Status (Optional — scheme-specific)
                </label>
                <select
                  id="wiz-marital"
                  value={maritalStatus}
                  onChange={(e) => setMaritalStatus(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  {MARITAL_STATUS_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-600 flex items-start gap-1">
                  <Info className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] mt-0.5" />
                  <span>
                    Why we ask: Only needed if you want to discover marriage grants, widow pensions, or single-parent benefits.
                  </span>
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
                Step 3: Financial Information
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Many scholarships, housing subsidies, and pensions have annual family income ceilings.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="wiz-income-range"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Annual Family Income Range (Optional)
                </label>
                <select
                  id="wiz-income-range"
                  value={incomeRange}
                  onChange={(e) => handleIncomeRangeChange(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  {INCOME_RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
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
                    Approximate Annual Income in ₹ (Optional)
                  </label>
                  <input
                    id="wiz-annual-income"
                    type="number"
                    min={0}
                    step={5000}
                    value={annualIncome}
                    onChange={(e) => setAnnualIncome(e.target.value)}
                    placeholder="e.g. 150000"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F2744] tabular-nums"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Used to compare against exact official income limits (e.g. ₹2,50,000/year).
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="wiz-income-cat"
                    className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                  >
                    Household Income / Ration Category (Optional)
                  </label>
                  <select
                    id="wiz-income-cat"
                    value={incomeCategory}
                    onChange={(e) => setIncomeCategory(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                  >
                    {INCOME_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-slate-600 flex items-start gap-1">
                    <Info className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] mt-0.5" />
                    <span>
                      Why we ask: Helps identify BPL, Antyodaya (AAY), and EWS healthcare or pension programs.
                    </span>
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
                Step 4: Additional Eligibility Indicators
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Every field below is optional and clearly explains how it improves scheme matching.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="wiz-social"
                  className="block text-xs font-semibold text-[#0F2744] mb-1.5"
                >
                  Social Category (Optional)
                </label>
                <select
                  id="wiz-social"
                  value={socialCategory}
                  onChange={(e) => setSocialCategory(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F2744]"
                >
                  <option value="">Prefer not to specify / Skip</option>
                  {SOCIAL_CATEGORY_OPTIONS.map((sc) => (
                    <option key={sc} value={sc}>
                      {sc}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-600 flex items-start gap-1">
                  <Info className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8] mt-0.5" />
                  <span>
                    Why we ask: Required only to match SC/ST/OBC/Minority scholarships and hostel fee waivers.
                  </span>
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
                  <span>Person with Disability (Optional)</span>
                </label>
                <p className="text-[11px] text-slate-600">
                  Why we ask: Surfaces UDID assistive devices, scholarships, and benchmark (40%+) disability pensions.
                </p>
                {hasDisability && (
                  <div>
                    <label
                      htmlFor="wiz-disability-pct"
                      className="block text-[11px] font-medium text-[#0F2744] mb-1"
                    >
                      Disability Percentage (Optional)
                    </label>
                    <input
                      id="wiz-disability-pct"
                      type="number"
                      min={0}
                      max={100}
                      value={disabilityPct}
                      onChange={(e) => setDisabilityPct(e.target.value)}
                      placeholder="e.g. 40"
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
                  Currently a Student
                </span>
                <span className="text-[11px] text-slate-600">
                  Matches academic scholarships & student credit cards.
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
                  Farmer / Agricultural Worker
                </span>
                <span className="text-[11px] text-slate-600">
                  Matches PM-KISAN, Krishak Bandhu & crop assurance.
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
                  Entrepreneur / SHG Member
                </span>
                <span className="text-[11px] text-slate-600">
                  Matches Mudra credit & small-business grants.
                </span>
              </label>
            </div>

            <div>
              <label
                htmlFor="wiz-note"
                className="block text-xs font-semibold text-[#0F2744] mb-1.5"
              >
                Optional Household Needs Note (Encrypted at rest — do NOT include Aadhaar/PAN)
              </label>
              <textarea
                id="wiz-note"
                rows={2}
                value={householdNote}
                onChange={(e) => setHouseholdNote(e.target.value)}
                placeholder="e.g. Looking for postgraduate scholarships or senior citizen healthcare coverage..."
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
                  Profile Setup Summary
                </h2>
                <p className="text-xs text-slate-700 mt-0.5">
                  You provided{" "}
                  <strong className="tabular-nums">{completedAttributeCount}</strong>{" "}
                  of 8 core matching attributes. Review or edit any section below before opening your dashboard.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Summary Card 1 */}
              <div className="rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    1. Basic Information
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="text-xs space-y-1 text-slate-700">
                  <div>
                    <dt className="inline text-slate-500">Age / DOB: </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {age ? `${age} yrs` : "Not set"}
                      {dateOfBirth ? ` (${dateOfBirth})` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">Location: </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {state || "Not set"}
                      {district ? `, ${district}` : ""}
                      {residenceType ? ` (${residenceType})` : ""}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Summary Card 2 */}
              <div className="rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    2. Personal Profile
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="text-xs space-y-1 text-slate-700">
                  <div>
                    <dt className="inline text-slate-500">Gender: </dt>
                    <dd className="inline font-medium text-[#0F2744] capitalize">
                      {gender ? gender.replace(/_/g, " ") : "Skipped"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">Occupation: </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {occupation || "Not set"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">Education: </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {educationLevel || "Not set"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">Marital status: </dt>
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
                    3. Financial Info
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="text-xs space-y-1 text-slate-700">
                  <div>
                    <dt className="inline text-slate-500">Income range: </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {selectedIncomeRangeLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">Exact income: </dt>
                    <dd className="inline font-medium text-[#0F2744] tabular-nums">
                      {annualIncome
                        ? `₹${Number(annualIncome).toLocaleString("en-IN")}/yr`
                        : "Not specified"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">Category: </dt>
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
                    4. Additional Eligibility
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                </div>
                <dl className="text-xs space-y-1 text-slate-700">
                  <div>
                    <dt className="inline text-slate-500">Social category: </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {socialCategory || "Skipped"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">Disability: </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {hasDisability
                        ? `Yes${disabilityPct ? ` (${disabilityPct}%)` : ""}`
                        : "No"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline text-slate-500">Indicators: </dt>
                    <dd className="inline font-medium text-[#0F2744]">
                      {[
                        isStudent ? "Student" : null,
                        isFarmer ? "Farmer" : null,
                        isEntrepreneur ? "Entrepreneur/SHG" : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "None selected"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <ShieldCheck className="h-4 w-4 text-[#1D4ED8] shrink-0" />
                <span>
                  Your profile is private. You can update consent, export JSON, or delete your account anytime.
                </span>
              </div>
              <Link
                href="/profile"
                className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                Privacy & Consent Settings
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
                Previous Step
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
                  Skip this step
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleNextStep}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
                >
                  {saving
                    ? "Saving..."
                    : step === 4
                    ? "Review Summary"
                    : "Save & Continue"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            )}

            {step === 5 && (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinishWizard}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
              >
                {saving
                  ? "Saving Profile..."
                  : "Complete Setup & Go to Homepage"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
