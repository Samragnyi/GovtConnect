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
import { useApp } from "@/components/AppProvider";
import {
  localizeDistrictName,
  localizeOption,
  localizeStateName,
} from "@/lib/locales/helpers";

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
  const { language } = useApp();
  const isHi = language === "hi";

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
      aria-label={isHi ? "योजना और सुविधा फ़िल्टर" : "Filter schemes and facilities"}
      className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-sm font-bold text-[#0F2744] flex items-center gap-2">
          <Filter className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
          <span>{isHi ? "स्थान और योजना फ़िल्टर" : "Location & Scheme Filters"}</span>
        </h3>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isHi ? "सभी फ़िल्टर हटाएं" : "Clear all filters"}</span>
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
              {isHi ? "राज्य / केंद्र शासित प्रदेश" : "State / Union Territory"}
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
                  {localizeStateName(s.name, language)} (
                  {isHi
                    ? s.type === "Union Territory"
                      ? "केंद्र शासित"
                      : "राज्य"
                    : s.type === "Union Territory"
                    ? "UT"
                    : "State"}
                  )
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
              {isHi ? "जिला" : "District"}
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
                {isHi
                  ? `सभी जिले (${stateObj.districts.length})`
                  : `All Districts (${stateObj.districts.length})`}
              </option>
              {stateObj.districts.map((d) => (
                <option key={d} value={d}>
                  {localizeDistrictName(d, language)}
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
            {isHi ? "प्रखंड अथवा नगर पालिका" : "Block or Municipality"}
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
              <option value="All">
                {isHi ? "पहले एक जिला चुनें" : "Select a district first"}
              </option>
            ) : !localBodySupported ? (
              <option value="All">
                {isHi
                  ? `${localizeDistrictName(filters.district, language)} के लिए अभी मैप नहीं किया गया`
                  : `Not mapped yet for ${filters.district}`}
              </option>
            ) : (
              <>
                <option value="All">
                  {isHi
                    ? `सभी प्रखंड एवं नगर पालिकाएं (${localBodies.length})`
                    : `All Blocks & Municipalities (${localBodies.length})`}
                </option>
                {localBodies.map((lb) => (
                  <option key={lb.name} value={lb.name}>
                    {localizeDistrictName(lb.name, language)} (
                    {isHi
                      ? lb.areaType === "urban"
                        ? "शहरी"
                        : "ग्रामीण"
                      : lb.areaType === "urban"
                      ? "Urban"
                      : "Rural"}
                    )
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-600 mb-1">
            {isHi ? "ग्रामीण अथवा शहरी क्षेत्र" : "Rural or Urban Area"}
          </span>
          <div
            className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 min-h-[40px]"
            role="group"
            aria-label={isHi ? "ग्रामीण या शहरी फ़िल्टर" : "Filter by rural or urban area"}
          >
            {(
              [
                { value: "all", labelEn: "All", labelHi: "सभी" },
                { value: "rural", labelEn: "Rural", labelHi: "ग्रामीण" },
                { value: "urban", labelEn: "Urban", labelHi: "शहरी" },
              ] as Array<{ value: AreaTypeFilter; labelEn: string; labelHi: string }>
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
                  {isHi ? opt.labelHi : opt.labelEn}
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
            {isHi ? "योजना श्रेणी" : "Scheme Category"}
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
            <option value="All">{isHi ? "सभी श्रेणियां" : "All Categories"}</option>
            {SCHEME_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {localizeOption("categoryShort", c.slug, language)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="loc-filter-department"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            {isHi ? "सरकारी विभाग" : "Government Department"}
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
            <option value="All">{isHi ? "सभी विभाग" : "All Departments"}</option>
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
            {isHi ? "लक्षित लाभार्थी" : "Target Beneficiaries"}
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
                {localizeOption("targetBeneficiary", opt.value, language)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="loc-filter-level"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            {isHi ? "शासन स्तर" : "Government Level"}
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
            <option value="All">
              {isHi ? "केंद्रीय, राज्य एवं जिला" : "Central, State & District"}
            </option>
            <option value="State">
              {isHi ? "केवल राज्य स्तर" : "State Level Only"}
            </option>
            <option value="Central">
              {isHi ? "केंद्रीय (अखिल भारतीय)" : "Central (All India)"}
            </option>
            <option value="District">
              {isHi ? "केवल जिला / नगर पालिका" : "District / Municipal Only"}
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor="loc-filter-elig-gender"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            {isHi ? "पात्रता: लिंग / आयु" : "Eligibility: Gender / Age"}
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label={isHi ? "लिंग पात्रता फ़िल्टर" : "Filter by gender eligibility"}
              value={filters.eligibilityGender}
              onChange={(e) =>
                onChange({
                  ...filters,
                  eligibilityGender: e.target.value as EligibilityGenderFilter,
                })
              }
              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="All">{isHi ? "कोई भी लिंग" : "Any Gender"}</option>
              <option value="Female">{isHi ? "महिला / बालिका" : "Women / Girls"}</option>
              <option value="Any">{isHi ? "सभी के लिए" : "Open to All"}</option>
            </select>

            <select
              aria-label={isHi ? "आयु पात्रता फ़िल्टर" : "Filter by age eligibility"}
              value={filters.eligibilityAge}
              onChange={(e) =>
                onChange({
                  ...filters,
                  eligibilityAge: e.target.value as EligibilityAgeFilter,
                })
              }
              className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="All">{isHi ? "कोई भी आयु" : "Any Age"}</option>
              <option value="children_youth">{isHi ? "युवा (13–25)" : "Youth (13–25)"}</option>
              <option value="adults">{isHi ? "वयस्क (18–59)" : "Adults (18–59)"}</option>
              <option value="seniors">{isHi ? "वरिष्ठ (60+)" : "Seniors (60+)"}</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="loc-filter-elig-income"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            {isHi ? "पात्रता: आय नियम" : "Eligibility: Income Rule"}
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
            <option value="All">{isHi ? "कोई भी आय मानदंड" : "Any Income Criteria"}</option>
            <option value="up_to_1_5l">{isHi ? "आय ≤ ₹1.5 लाख" : "Includes Income ≤ ₹1.5L"}</option>
            <option value="up_to_2_5l">{isHi ? "आय ≤ ₹2.5 लाख" : "Includes Income ≤ ₹2.5L"}</option>
            <option value="no_cap">{isHi ? "कोई निश्चित आय सीमा नहीं" : "No Fixed Income Cap"}</option>
          </select>
        </div>
      </div>
    </section>
  );
}
