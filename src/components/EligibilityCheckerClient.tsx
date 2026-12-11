"use client";

import React, { useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { EligibilityResult, User, UserProfile } from "@/lib/types";
import {
  EDUCATION_OPTIONS,
  OCCUPATION_OPTIONS,
  SCHEME_CATEGORIES,
  SOCIAL_CATEGORY_OPTIONS,
} from "@/lib/constants/categories";
import {
  INDIAN_STATES_AND_UTS,
  getDistrictsForState,
} from "@/lib/constants/geography";
import { useApp } from "@/components/AppProvider";
import { SchemeCard } from "@/components/SchemeCard";

interface EligibilityUiSnapshot {
  age: string;
  gender: string;
  state: string;
  district: string;
  residenceType: string;
  occupation: string;
  educationLevel: string;
  annualIncome: string;
  socialCategory: string;
  hasDisability: boolean;
  disabilityPct: string;
  isStudent: boolean;
  isFarmer: boolean;
  isEntrepreneur: boolean;
  targetCategory: string;
  saveToProfile: boolean;
  results: EligibilityResult[] | null;
  summary: {
    eligible: number;
    potential: number;
    ineligible: number;
  } | null;
  viewTab: "all" | "eligible" | "potential" | "ineligible";
}

export function EligibilityCheckerClient({
  initialCategory = "All",
}: {
  initialCategory?: string;
}) {
  const {
    user,
    profile,
    refreshAuth,
    notify,
    isClientHydrated,
    currentNavId,
    getEntryPageState,
    setEntryPageState,
  } = useApp();

  return (
    <EligibilityCheckerForm
      key={profile?.updated_at || user?.id || "guest"}
      initialCategory={initialCategory}
      user={user}
      profile={profile}
      refreshAuth={refreshAuth}
      notify={notify}
      isClientHydrated={isClientHydrated}
      currentNavId={currentNavId}
      getEntryPageState={getEntryPageState}
      setEntryPageState={setEntryPageState}
    />
  );
}

function EligibilityCheckerForm({
  initialCategory,
  user,
  profile,
  refreshAuth,
  notify,
  isClientHydrated,
  currentNavId,
  getEntryPageState,
  setEntryPageState,
}: {
  initialCategory: string;
  user: User | null;
  profile: UserProfile | null;
  refreshAuth: () => Promise<unknown>;
  notify: (text: string, tone?: "info" | "success" | "error") => void;
  isClientHydrated: boolean;
  currentNavId: string | null;
  getEntryPageState: <T>(namespace: string) => T | null;
  setEntryPageState: <T>(namespace: string, value: T) => void;
}) {
  const initialSaved = isClientHydrated
    ? getEntryPageState<EligibilityUiSnapshot>("eligibility")
    : null;

  const [age, setAge] = useState<string>(
    () =>
      initialSaved?.age ??
      (profile?.age !== null && profile?.age !== undefined
        ? String(profile.age)
        : "")
  );
  const [gender, setGender] = useState<string>(
    () => initialSaved?.gender ?? (profile?.gender || "")
  );
  const [state, setState] = useState<string>(
    () => initialSaved?.state ?? (profile?.state || "West Bengal")
  );
  const [district, setDistrict] = useState<string>(
    () => initialSaved?.district ?? (profile?.district || "")
  );
  const [residenceType, setResidenceType] = useState<string>(
    () => initialSaved?.residenceType ?? (profile?.residence_type || "")
  );
  const [occupation, setOccupation] = useState<string>(
    () => initialSaved?.occupation ?? (profile?.occupation || "")
  );
  const [educationLevel, setEducationLevel] = useState<string>(
    () => initialSaved?.educationLevel ?? (profile?.education_level || "")
  );
  const [annualIncome, setAnnualIncome] = useState<string>(
    () =>
      initialSaved?.annualIncome ??
      (profile?.annual_income_inr !== null &&
      profile?.annual_income_inr !== undefined
        ? String(profile.annual_income_inr)
        : "")
  );
  const [socialCategory, setSocialCategory] = useState<string>(
    () => initialSaved?.socialCategory ?? (profile?.social_category || "")
  );
  const [hasDisability, setHasDisability] = useState<boolean>(
    () => initialSaved?.hasDisability ?? Boolean(profile?.has_disability)
  );
  const [disabilityPct, setDisabilityPct] = useState<string>(
    () =>
      initialSaved?.disabilityPct ??
      (profile?.disability_percentage !== null &&
      profile?.disability_percentage !== undefined
        ? String(profile.disability_percentage)
        : "")
  );
  const [isStudent, setIsStudent] = useState<boolean>(
    () => initialSaved?.isStudent ?? Boolean(profile?.is_student)
  );
  const [isFarmer, setIsFarmer] = useState<boolean>(
    () => initialSaved?.isFarmer ?? Boolean(profile?.is_farmer)
  );
  const [isEntrepreneur, setIsEntrepreneur] = useState<boolean>(
    () => initialSaved?.isEntrepreneur ?? Boolean(profile?.is_entrepreneur)
  );
  const [targetCategory, setTargetCategory] = useState<string>(
    () => initialSaved?.targetCategory ?? initialCategory
  );
  const [saveToProfile, setSaveToProfile] = useState<boolean>(
    () => initialSaved?.saveToProfile ?? false
  );

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<EligibilityResult[] | null>(
    () => initialSaved?.results ?? null
  );
  const [summary, setSummary] = useState<{
    eligible: number;
    potential: number;
    ineligible: number;
  } | null>(() => initialSaved?.summary ?? null);
  const [viewTab, setViewTab] = useState<
    "all" | "eligible" | "potential" | "ineligible"
  >(() => initialSaved?.viewTab ?? "all");

  useLayoutEffect(() => {
    const saved = getEntryPageState<EligibilityUiSnapshot>("eligibility");
    if (!saved) return;
    queueMicrotask(() => {
      setAge(saved.age);
      setGender(saved.gender);
      setState(saved.state);
      setDistrict(saved.district);
      setResidenceType(saved.residenceType);
      setOccupation(saved.occupation);
      setEducationLevel(saved.educationLevel);
      setAnnualIncome(saved.annualIncome);
      setSocialCategory(saved.socialCategory);
      setHasDisability(saved.hasDisability);
      setDisabilityPct(saved.disabilityPct);
      setIsStudent(saved.isStudent);
      setIsFarmer(saved.isFarmer);
      setIsEntrepreneur(saved.isEntrepreneur);
      setTargetCategory(saved.targetCategory);
      setSaveToProfile(saved.saveToProfile);
      setResults(saved.results);
      setSummary(saved.summary);
      setViewTab(saved.viewTab);
    });
  }, [currentNavId, getEntryPageState]);

  useEffect(() => {
    if (!isClientHydrated) return;
    setEntryPageState<EligibilityUiSnapshot>("eligibility", {
      age,
      gender,
      state,
      district,
      residenceType,
      occupation,
      educationLevel,
      annualIncome,
      socialCategory,
      hasDisability,
      disabilityPct,
      isStudent,
      isFarmer,
      isEntrepreneur,
      targetCategory,
      saveToProfile,
      results,
      summary,
      viewTab,
    });
  }, [
    isClientHydrated,
    age,
    gender,
    state,
    district,
    residenceType,
    occupation,
    educationLevel,
    annualIncome,
    socialCategory,
    hasDisability,
    disabilityPct,
    isStudent,
    isFarmer,
    isEntrepreneur,
    targetCategory,
    saveToProfile,
    results,
    summary,
    viewTab,
    setEntryPageState,
  ]);

  const districts = getDistrictsForState(state);

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        age: age.trim() !== "" ? Number(age) : null,
        gender,
        state,
        district,
        residence_type: residenceType,
        occupation,
        education_level: educationLevel,
        annual_income_inr: annualIncome.trim() !== "" ? Number(annualIncome) : null,
        social_category: socialCategory,
        has_disability: hasDisability,
        disability_percentage:
          hasDisability && disabilityPct.trim() !== ""
            ? Number(disabilityPct)
            : null,
        is_student: isStudent || occupation === "Student",
        is_farmer:
          isFarmer || occupation === "Farmer / Agricultural Worker",
        is_entrepreneur:
          isEntrepreneur || occupation === "Self-Employed / Small Business",
        target_category: targetCategory,
        saveToProfile: Boolean(user && saveToProfile),
      };

      const res = await fetch("/api/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Unable to evaluate eligibility.", "error");
        return;
      }

      setResults(data.results);
      setSummary(data.summary);
      setViewTab("all");
      if (user && saveToProfile) {
        await refreshAuth();
        notify("Eligibility checked and saved to your profile.", "success");
      }
    } finally {
      setLoading(false);
    }
  }

  const displayedResults =
    results?.filter((r) => (viewTab === "all" ? true : r.status === viewTab)) ||
    [];

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleCheck}
        className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#0F2744]">
              Tell Us About Yourself
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              No Aadhaar, PAN, or phone OTP required. Answer only the fields relevant to your query.
            </p>
          </div>
          {!user && (
            <Link
              href="/auth/login"
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Sign in to pre-fill from saved profile →
            </Link>
          )}
        </div>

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
              placeholder="e.g., 20"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Gender
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">Select gender</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              State / Union Territory
            </label>
            <select
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setDistrict("");
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">Select state</option>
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
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">Any / Not specified</option>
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
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">Select Rural / Urban</option>
              <option value="rural">Rural (Gram Panchayat / Block)</option>
              <option value="urban">Urban (Municipality / Corporation)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Primary Occupation / Status
            </label>
            <select
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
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
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Education Level
            </label>
            <select
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">Select education</option>
              {EDUCATION_OPTIONS.map((ed) => (
                <option key={ed} value={ed}>
                  {ed}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Annual Family Income (₹ INR)
            </label>
            <input
              type="number"
              min={0}
              step={5000}
              value={annualIncome}
              onChange={(e) => setAnnualIncome(e.target.value)}
              placeholder="e.g., 120000"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Social Category
            </label>
            <select
              value={socialCategory}
              onChange={(e) => setSocialCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">Select category (optional)</option>
              {SOCIAL_CATEGORY_OPTIONS.map((sc) => (
                <option key={sc} value={sc}>
                  {sc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F2744] mb-1">
              Focus Benefit Category
            </label>
            <select
              value={targetCategory}
              onChange={(e) => setTargetCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="All">Check Across All Categories</option>
              {SCHEME_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.shortTitle}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isStudent}
                onChange={(e) => setIsStudent(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Currently a student
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isFarmer}
                onChange={(e) => setIsFarmer(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Cultivating farmer / Bargadar
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isEntrepreneur}
                onChange={(e) => setIsEntrepreneur(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Small business / SHG member
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={hasDisability}
                onChange={(e) => setHasDisability(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Person with Disability (PwD)
            </label>
          </div>

          {hasDisability && (
            <div>
              <label className="block text-xs font-semibold text-[#0F2744] mb-1">
                Certified Disability Percentage (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={disabilityPct}
                onChange={(e) => setDisabilityPct(e.target.value)}
                placeholder="e.g., 40"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
          {user ? (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={saveToProfile}
                onChange={(e) => setSaveToProfile(e.target.checked)}
                className="rounded border-slate-300 text-blue-600"
              />
              Also update my saved GovtConnect profile with these answers
            </label>
          ) : (
            <span className="text-xs text-slate-500">
              Checking as guest — nothing is stored on our servers.
            </span>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? "Evaluating Rules..." : "Find Matching Schemes"}
          </button>
        </div>
      </form>

      {/* Results Section */}
      {results && summary && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setViewTab("all")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewTab === "all"
                    ? "bg-[#0F2744] text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                All ({results.length})
              </button>
              <button
                type="button"
                onClick={() => setViewTab("eligible")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewTab === "eligible"
                    ? "bg-emerald-700 text-white"
                    : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Likely Eligible ({summary.eligible})
              </button>
              <button
                type="button"
                onClick={() => setViewTab("potential")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewTab === "potential"
                    ? "bg-amber-600 text-white"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                Verify Details ({summary.potential})
              </button>
              <button
                type="button"
                onClick={() => setViewTab("ineligible")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  viewTab === "ineligible"
                    ? "bg-slate-700 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <XCircle className="h-3.5 w-3.5" />
                Not Eligible ({summary.ineligible})
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Deterministic rule match — verify final terms on official portals.
            </p>
          </div>

          <div className="space-y-4">
            {displayedResults.map((res) => (
              <div
                key={res.scheme.scheme_id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-5"
              >
                <div className="lg:col-span-7">
                  <SchemeCard
                    scheme={res.scheme}
                    matchBadge={{
                      label:
                        res.status === "eligible"
                          ? `Likely Eligible (${res.score}% rule match)`
                          : res.status === "potential"
                          ? "Potentially Eligible — Verify"
                          : "Rule Mismatch",
                      tone: res.status,
                    }}
                  />
                </div>

                <div className="lg:col-span-5 rounded-xl bg-[#F8FBFF] border border-blue-100 p-4 space-y-3 text-xs">
                  <p className="font-bold text-[#0F2744] text-sm">
                    Rule-by-Rule Explanation
                  </p>

                  {res.matchedRules.length > 0 && (
                    <div>
                      <p className="font-semibold text-emerald-800 mb-1 flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Matched Criteria
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-slate-700">
                        {res.matchedRules.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {res.unmetRules.length > 0 && (
                    <div>
                      <p className="font-semibold text-red-700 mb-1 flex items-center gap-1">
                        <XCircle className="h-3.5 w-3.5" /> Unmet Requirements
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-red-900">
                        {res.unmetRules.map((u, i) => (
                          <li key={i}>{u}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {res.verifyConditions.length > 0 && (
                    <div>
                      <p className="font-semibold text-amber-800 mb-1 flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5" /> Conditions to Confirm
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-slate-600">
                        {res.verifyConditions.map((v, i) => (
                          <li key={i}>{v}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
