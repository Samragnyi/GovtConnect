"use client";

import React, { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Filter, RotateCcw, Search } from "lucide-react";
import type { Scheme } from "@/lib/types";
import {
  EDUCATION_OPTIONS,
  OCCUPATION_OPTIONS,
  SCHEME_CATEGORIES,
} from "@/lib/constants/categories";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/geography";
import { useApp } from "@/components/AppProvider";
import { SchemeCard } from "@/components/SchemeCard";

export function SchemeExplorerClient({
  initialSchemes,
  initialFilters,
}: {
  initialSchemes: Scheme[];
  initialFilters: {
    q?: string;
    state?: string;
    category?: string;
    level?: string;
    gender?: string;
    occupation?: string;
    education?: string;
    age?: string;
    maxIncome?: string;
    verification?: string;
  };
}) {
  const pathname = usePathname();
  const { replaceCurrentTrailUrl } = useApp();
  const [q, setQ] = useState(initialFilters.q || "");
  const [state, setState] = useState(initialFilters.state || "All");
  const [category, setCategory] = useState(initialFilters.category || "All");
  const [level, setLevel] = useState(initialFilters.level || "All");
  const [gender, setGender] = useState(initialFilters.gender || "All");
  const [occupation, setOccupation] = useState(initialFilters.occupation || "All");
  const [education, setEducation] = useState(initialFilters.education || "All");
  const [age, setAge] = useState(initialFilters.age || "");
  const [maxIncome, setMaxIncome] = useState(initialFilters.maxIncome || "");
  const [verification, setVerification] = useState(
    initialFilters.verification || "All"
  );
  const [searchSynced, setSearchSynced] = useState(false);

  // Restore filters from window.location.search on mount / Back navigation (handles Next Router Cache)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const applyFromSearch = () => {
      const sp = new URLSearchParams(window.location.search);
      setQ(sp.get("q") ?? initialFilters.q ?? "");
      setState(sp.get("state") ?? initialFilters.state ?? "All");
      setCategory(sp.get("category") ?? initialFilters.category ?? "All");
      setLevel(sp.get("level") ?? initialFilters.level ?? "All");
      setGender(sp.get("gender") ?? initialFilters.gender ?? "All");
      setOccupation(sp.get("occupation") ?? initialFilters.occupation ?? "All");
      setEducation(sp.get("education") ?? initialFilters.education ?? "All");
      setAge(sp.get("age") ?? initialFilters.age ?? "");
      setMaxIncome(sp.get("maxIncome") ?? initialFilters.maxIncome ?? "");
      setVerification(
        sp.get("verification") ?? initialFilters.verification ?? "All"
      );
      setSearchSynced(true);
    };

    applyFromSearch();
    window.addEventListener("popstate", applyFromSearch);
    return () => window.removeEventListener("popstate", applyFromSearch);
  }, [
    initialFilters.age,
    initialFilters.category,
    initialFilters.education,
    initialFilters.gender,
    initialFilters.level,
    initialFilters.maxIncome,
    initialFilters.occupation,
    initialFilters.q,
    initialFilters.state,
    initialFilters.verification,
  ]);

  // Keep URL query parameters and current nav trail entry in sync with active filters
  useEffect(() => {
    if (typeof window === "undefined" || !searchSynced) return;

    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q);
    if (state !== "All") sp.set("state", state);
    const defaultCategory = initialFilters.category || "All";
    if (category !== defaultCategory && category !== "All") {
      sp.set("category", category);
    } else if (!initialFilters.category && category !== "All") {
      sp.set("category", category);
    }
    if (level !== "All") sp.set("level", level);
    if (gender !== "All") sp.set("gender", gender);
    if (occupation !== "All") sp.set("occupation", occupation);
    if (education !== "All") sp.set("education", education);
    if (age.trim()) sp.set("age", age);
    if (maxIncome.trim()) sp.set("maxIncome", maxIncome);
    if (verification !== "All") sp.set("verification", verification);

    const qs = sp.toString();
    const nextUrl = qs ? `${pathname}?${qs}` : pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(window.history.state, "", nextUrl);
    }
    replaceCurrentTrailUrl(nextUrl);
  }, [
    pathname,
    searchSynced,
    q,
    state,
    category,
    level,
    gender,
    occupation,
    education,
    age,
    maxIncome,
    verification,
    initialFilters.category,
    replaceCurrentTrailUrl,
  ]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const ageNum = age.trim() !== "" ? Number(age) : null;
    const incNum = maxIncome.trim() !== "" ? Number(maxIncome) : null;

    return initialSchemes.filter((s) => {
      if (query) {
        const hay = [
          s.name,
          s.description,
          s.scheme_id,
          s.department,
          ...s.target_beneficiaries,
          ...s.benefits,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }

      if (
        state !== "All" &&
        s.state_coverage !== "All India" &&
        s.state_coverage.toLowerCase() !== state.toLowerCase()
      ) {
        return false;
      }

      if (category !== "All" && s.category !== category) return false;
      if (level !== "All" && s.government_level !== level) return false;

      if (
        gender !== "All" &&
        s.gender_requirement !== "Any" &&
        s.gender_requirement.toLowerCase() !== gender.toLowerCase()
      ) {
        return false;
      }

      if (occupation !== "All") {
        const req = s.occupation_requirement.toLowerCase();
        const occ = occupation.toLowerCase();
        if (req !== "any" && !req.startsWith("any (") && !req.includes(occ) && !occ.includes(req)) {
          return false;
        }
      }

      if (education !== "All") {
        const reqEdu = s.education_requirement.toLowerCase();
        if (reqEdu !== "any" && !reqEdu.includes(education.toLowerCase().split(" ")[0])) {
          return false;
        }
      }

      if (ageNum !== null && !Number.isNaN(ageNum)) {
        if (s.min_age !== null && ageNum < s.min_age) return false;
        if (s.max_age !== null && ageNum > s.max_age) return false;
      }

      if (incNum !== null && !Number.isNaN(incNum)) {
        if (s.income_limit_inr !== null && incNum > s.income_limit_inr) return false;
      }

      if (verification !== "All" && s.verification_status !== verification) {
        return false;
      }

      return true;
    });
  }, [
    initialSchemes,
    q,
    state,
    category,
    level,
    gender,
    occupation,
    education,
    age,
    maxIncome,
    verification,
  ]);

  function resetAll() {
    setQ("");
    setState("All");
    setCategory(initialFilters.category || "All");
    setLevel("All");
    setGender("All");
    setOccupation("All");
    setEducation("All");
    setAge("");
    setMaxIncome("");
    setVerification("All");
  }

  return (
    <div className="space-y-6">
      {/* Search & Filter Panel */}
      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F2744]">
            <Filter className="h-4 w-4 text-blue-700" />
            Filter Government Schemes
          </div>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-700 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Keyword, scheme name, department, or ID..."
              className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by State or UT"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All States & UTs (incl. Central)</option>
            {INDIAN_STATES_AND_UTS.map((st) => (
              <option key={st.code} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All Categories</option>
            {SCHEME_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.shortTitle}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Government Level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All Government Levels</option>
            <option value="Central">Central Government</option>
            <option value="State">State Government</option>
            <option value="District">District Program</option>
            <option value="Local">Local Facility</option>
          </select>

          <select
            aria-label="Filter by Gender"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
          >
            <option value="All">Any Gender</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
          </select>

          <select
            aria-label="Filter by Occupation"
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All Occupations</option>
            {OCCUPATION_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Education"
            value={education}
            onChange={(e) => setEducation(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All Education Levels</option>
            {EDUCATION_OPTIONS.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>

          <input
            type="number"
            min={0}
            max={120}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="Your Age (years)"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />

          <input
            type="number"
            min={0}
            step={10000}
            value={maxIncome}
            onChange={(e) => setMaxIncome(e.target.value)}
            placeholder="Annual Household Income (₹)"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />

          <select
            aria-label="Filter by Verification Status"
            value={verification}
            onChange={(e) => setVerification(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All Verification Statuses</option>
            <option value="verified_official">Verified Reference</option>
            <option value="demo_sample">Demonstration Sample</option>
            <option value="unverified">Unverified / Pending</option>
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-sm text-slate-600">
        <p>
          Showing <strong className="text-[#0F2744]">{filtered.length}</strong>{" "}
          {filtered.length === 1 ? "scheme" : "schemes"}
        </p>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-semibold text-[#0F2744]">No matching schemes found</p>
          <p className="mt-1 text-sm text-slate-600">
            Try clearing some filters or use the Smart Eligibility Checker for personalized matches.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-4 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
          >
            Show All Schemes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((s) => (
            <SchemeCard key={s.scheme_id} scheme={s} />
          ))}
        </div>
      )}
    </div>
  );
}
