"use client";

import React from "react";
import { Filter, RotateCcw } from "lucide-react";
import { SCHEME_CATEGORIES } from "@/lib/constants/categories";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/geography";
import { getSupportedLocalBodies } from "@/lib/constants/location-explorer";
import {
  TARGET_BENEFICIARY_OPTIONS,
  type AreaTypeFilter,
  type EligibilityAgeFilter,
  type EligibilityGenderFilter,
  type EligibilityIncomeFilter,
  type LocationExplorerFilterState,
  type TargetBeneficiaryFilter,
} from "@/lib/location-filtering";
import type { GovernmentLevel, SchemeCategorySlug } from "@/lib/types";

export function LocationFiltersBar({
  filters,
  onChange,
  onReset,
  departments,
  showStateSelector = true,
  showDistrictSelector = true,
}: {
  filters: LocationExplorerFilterState;
  onChange: (next: LocationExplorerFilterState) => void;
  onReset: () => void;
  departments: string[];
  showStateSelector?: boolean;
  showDistrictSelector?: boolean;
}) {
  const stateObj =
    INDIAN_STATES_AND_UTS.find((s) => s.name === filters.state) ||
    INDIAN_STATES_AND_UTS[0];

  const localBodies = getSupportedLocalBodies(filters.state, filters.district);
  const localBodySupported = localBodies.length > 0;

  const hasActiveFilters =
    filters.blockOrMunicipality !== "All" ||
    filters.areaType !== "all" ||
    filters.governmentLevel !== "All" ||
    filters.category !== "All" ||
    filters.department !== "All" ||
    filters.targetBeneficiary !== "All" ||
    filters.eligibilityGender !== "All" ||
    filters.eligibilityIncome !== "All" ||
    filters.eligibilityAge !== "All";

  return (
    <section
      aria-label="Filter schemes and facilities"
      className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-sm font-bold text-[#0F2744] flex items-center gap-2">
          <Filter className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
          <span>Location &amp; Scheme Filters</span>
        </h3>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear all filters</span>
          </button>
        )}
      </div>

      {/* Location Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {showStateSelector && (
          <div>
            <label
              htmlFor="loc-filter-state"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              State / Union Territory
            </label>
            <select
              id="loc-filter-state"
              value={filters.state}
              onChange={(e) =>
                onChange({
                  ...filters,
                  state: e.target.value,
                  district: "All",
                  blockOrMunicipality: "All",
                })
              }
              className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              {INDIAN_STATES_AND_UTS.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name} ({s.type === "Union Territory" ? "UT" : "State"})
                </option>
              ))}
            </select>
          </div>
        )}

        {showDistrictSelector && (
          <div>
            <label
              htmlFor="loc-filter-district"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              District
            </label>
            <select
              id="loc-filter-district"
              value={filters.district}
              onChange={(e) =>
                onChange({
                  ...filters,
                  district: e.target.value,
                  blockOrMunicipality: "All",
                })
              }
              className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="All">
                All Districts ({stateObj.districts.length})
              </option>
              {stateObj.districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label
            htmlFor="loc-filter-local-body"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Block or Municipality
          </label>
          <select
            id="loc-filter-local-body"
            value={filters.blockOrMunicipality}
            disabled={!localBodySupported}
            onChange={(e) => {
              const chosen = localBodies.find((lb) => lb.name === e.target.value);
              onChange({
                ...filters,
                blockOrMunicipality: e.target.value,
                areaType: chosen ? chosen.areaType : filters.areaType,
              });
            }}
            className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
          >
            {filters.district === "All" ? (
              <option value="All">Select a district first</option>
            ) : !localBodySupported ? (
              <option value="All">Not mapped yet for {filters.district}</option>
            ) : (
              <>
                <option value="All">
                  All Blocks &amp; Municipalities ({localBodies.length})
                </option>
                {localBodies.map((lb) => (
                  <option key={lb.name} value={lb.name}>
                    {lb.name} ({lb.areaType === "urban" ? "Urban" : "Rural"})
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-600 mb-1">
            Rural or Urban Area
          </span>
          <div
            className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 min-h-[40px]"
            role="group"
            aria-label="Filter by rural or urban area"
          >
            {(
              [
                { value: "all", label: "All" },
                { value: "rural", label: "Rural" },
                { value: "urban", label: "Urban" },
              ] as Array<{ value: AreaTypeFilter; label: string }>
            ).map((opt) => {
              const active = filters.areaType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...filters,
                      areaType: opt.value,
                    })
                  }
                  aria-pressed={active}
                  className={`rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-white text-[#0F2744] shadow-sm font-semibold"
                      : "text-slate-600 hover:text-[#0F2744]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scheme & Eligibility Filters Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 pt-3 border-t border-slate-100">
        <div>
          <label
            htmlFor="loc-filter-category"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Scheme Category
          </label>
          <select
            id="loc-filter-category"
            value={filters.category}
            onChange={(e) =>
              onChange({
                ...filters,
                category: e.target.value as "All" | SchemeCategorySlug,
              })
            }
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">All Categories</option>
            {SCHEME_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.shortTitle}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="loc-filter-department"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Government Department
          </label>
          <select
            id="loc-filter-department"
            value={filters.department}
            onChange={(e) =>
              onChange({
                ...filters,
                department: e.target.value,
              })
            }
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="loc-filter-beneficiary"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Target Beneficiaries
          </label>
          <select
            id="loc-filter-beneficiary"
            value={filters.targetBeneficiary}
            onChange={(e) =>
              onChange({
                ...filters,
                targetBeneficiary: e.target.value as TargetBeneficiaryFilter,
              })
            }
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            {TARGET_BENEFICIARY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="loc-filter-level"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Government Level
          </label>
          <select
            id="loc-filter-level"
            value={filters.governmentLevel}
            onChange={(e) =>
              onChange({
                ...filters,
                governmentLevel: e.target.value as "All" | GovernmentLevel,
              })
            }
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">Central, State &amp; District</option>
            <option value="State">State Level Only</option>
            <option value="Central">Central (All India)</option>
            <option value="District">District / Municipal Only</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="loc-filter-elig-gender"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Eligibility: Gender / Age
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Filter by gender eligibility"
              value={filters.eligibilityGender}
              onChange={(e) =>
                onChange({
                  ...filters,
                  eligibilityGender: e.target.value as EligibilityGenderFilter,
                })
              }
              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="All">Any Gender</option>
              <option value="Female">Women / Girls</option>
              <option value="Any">Open to All</option>
            </select>

            <select
              aria-label="Filter by age eligibility"
              value={filters.eligibilityAge}
              onChange={(e) =>
                onChange({
                  ...filters,
                  eligibilityAge: e.target.value as EligibilityAgeFilter,
                })
              }
              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="All">Any Age</option>
              <option value="children_youth">Youth (13–25)</option>
              <option value="adults">Adults (18–59)</option>
              <option value="seniors">Seniors (60+)</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="loc-filter-elig-income"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Eligibility: Income Rule
          </label>
          <select
            id="loc-filter-elig-income"
            value={filters.eligibilityIncome}
            onChange={(e) =>
              onChange({
                ...filters,
                eligibilityIncome: e.target.value as EligibilityIncomeFilter,
              })
            }
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="All">Any Income Criteria</option>
            <option value="up_to_1_5l">Includes Income ≤ ₹1.5L</option>
            <option value="up_to_2_5l">Includes Income ≤ ₹2.5L</option>
            <option value="no_cap">No Fixed Income Cap</option>
          </select>
        </div>
      </div>
    </section>
  );
}
