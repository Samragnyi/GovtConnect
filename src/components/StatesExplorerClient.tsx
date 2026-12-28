"use client";

import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Building2,
  ExternalLink,
  MapPin,
  Search,
  ShieldCheck,
} from "lucide-react";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/geography";
import {
  getStateProfileByName,
  getSupportedLocalBodies,
  mergePublicFacilities,
  slugifyPlace,
} from "@/lib/constants/location-explorer";
import {
  DEFAULT_LOCATION_FILTERS,
  buildStateEightPillars,
  filterFacilitiesByLocation,
  filterSchemesByLocationAndFacets,
  type LocationExplorerFilterState,
} from "@/lib/location-filtering";
import type { Scheme, ServiceCenter } from "@/lib/types";
import { IndiaInteractiveMap } from "@/components/IndiaInteractiveMap";
import { LocationFiltersBar } from "@/components/LocationFiltersBar";
import { SchemeCard } from "@/components/SchemeCard";

const FacilityMapExplorer = dynamic(
  () =>
    import("@/components/FacilityMapExplorer").then(
      (m) => m.FacilityMapExplorer
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[420px] rounded-xl border border-slate-200 bg-slate-50 animate-pulse" />
    ),
  }
);
import { useApp } from "@/components/AppProvider";
import {
  localizeDistrictName,
  localizeOption,
  localizeStateName,
  localizeStateProfile,
} from "@/lib/locales/helpers";

interface StatesExplorerSnapshot {
  filters: LocationExplorerFilterState;
  stateSearch: string;
}

export function StatesExplorerClient({
  schemes,
  serviceCenters,
  initialState = "West Bengal",
  initialDistrict = "All",
}: {
  schemes: Scheme[];
  serviceCenters: ServiceCenter[];
  initialState?: string;
  initialDistrict?: string;
}) {
  const { isClientHydrated, currentNavId, getEntryPageState, setEntryPageState, language } =
    useApp();
  const isHi = language === "hi";

  const initialSaved = isClientHydrated
    ? getEntryPageState<StatesExplorerSnapshot>("states_v2")
    : null;

  const [filters, setFilters] = useState<LocationExplorerFilterState>(() => {
    if (initialSaved?.filters) return initialSaved.filters;
    return {
      ...DEFAULT_LOCATION_FILTERS,
      state: initialState,
      district: initialDistrict,
    };
  });
  const [stateSearch, setStateSearch] = useState(
    () => initialSaved?.stateSearch || ""
  );

  useLayoutEffect(() => {
    const saved = getEntryPageState<StatesExplorerSnapshot>("states_v2");
    if (!saved?.filters) return;
    queueMicrotask(() => {
      setFilters(saved.filters);
      setStateSearch(saved.stateSearch || "");
    });
  }, [currentNavId, getEntryPageState]);

  useEffect(() => {
    if (!isClientHydrated) return;
    setEntryPageState<StatesExplorerSnapshot>("states_v2", {
      filters,
      stateSearch,
    });
  }, [isClientHydrated, filters, stateSearch, setEntryPageState]);

  const allFacilities = useMemo(
    () => mergePublicFacilities(serviceCenters),
    [serviceCenters]
  );

  const stateObj = useMemo(
    () =>
      INDIAN_STATES_AND_UTS.find((s) => s.name === filters.state) ||
      INDIAN_STATES_AND_UTS[0],
    [filters.state]
  );

  const rawStateProfile = useMemo(
    () => getStateProfileByName(stateObj.name)!,
    [stateObj.name]
  );

  const stateProfile = useMemo(
    () => localizeStateProfile(rawStateProfile, language),
    [rawStateProfile, language]
  );

  const stateLocName = localizeStateName(stateObj.name, language);
  const districtLocName =
    filters.district === "All"
      ? isHi
        ? "सभी जिले"
        : "All Districts"
      : localizeDistrictName(filters.district, language);

  const localBodies = useMemo(
    () => getSupportedLocalBodies(stateObj.name, filters.district),
    [stateObj.name, filters.district]
  );

  const availableDepartments = useMemo(() => {
    const set = new Set<string>();
    for (const s of schemes) {
      if (
        s.state_coverage === "All India" ||
        s.state_coverage.toLowerCase() === stateObj.name.toLowerCase()
      ) {
        set.add(s.department);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [schemes, stateObj.name]);

  const filteredSchemes = useMemo(
    () => filterSchemesByLocationAndFacets(schemes, filters),
    [schemes, filters]
  );

  const facilitySummary = useMemo(
    () =>
      filterFacilitiesByLocation(allFacilities, {
        state: stateObj.name,
        district: filters.district,
        blockOrMunicipality: filters.blockOrMunicipality,
        areaType: filters.areaType,
        facilityType: "All",
        includeNationalLocators: false,
      }),
    [allFacilities, stateObj.name, filters]
  );

  const pillars = useMemo(
    () => buildStateEightPillars(stateObj.name, schemes, allFacilities),
    [stateObj.name, schemes, allFacilities]
  );

  const filteredStatesList = useMemo(() => {
    const q = stateSearch.trim().toLowerCase();
    if (!q) return INDIAN_STATES_AND_UTS;
    return INDIAN_STATES_AND_UTS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        localizeStateName(s.name, language).toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.districts.some((d) => d.toLowerCase().includes(q))
    );
  }, [stateSearch, language]);

  function handleSelectState(name: string) {
    setFilters((prev) => ({
      ...prev,
      state: name,
      district: "All",
      blockOrMunicipality: "All",
    }));
  }

  function handleResetFilters() {
    setFilters({
      ...DEFAULT_LOCATION_FILTERS,
      state: stateObj.name,
      district: "All",
    });
  }

  return (
    <div className="space-y-6">
      {/* Interactive Map of India + Selected State Command Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <IndiaInteractiveMap
            selectedState={stateObj.name}
            onSelectState={handleSelectState}
          />
        </div>

        <aside
          aria-labelledby="selected-state-card-heading"
          className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-[#1D4ED8]">
                {stateProfile.region} · {stateProfile.type}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{stateProfile.pilotStatus}</span>
              </span>
            </div>

            <h2
              id="selected-state-card-heading"
              className="font-display text-2xl font-bold text-[#0F2744] leading-tight"
            >
              {stateProfile.name}
            </h2>

            <div className="space-y-1">
              <p className="text-xs text-slate-500">
                {isHi ? "राजधानी:" : "Capital:"} <strong className="text-[#0F2744]">{stateProfile.capital}</strong> ·{" "}
                {isHi ? "कुल जिले:" : "Districts:"} <strong className="text-[#0F2744]">{stateObj.districts.length}</strong>
              </p>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                {stateProfile.overview}
              </p>
            </div>

            {/* Quick State Search + Controls */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={stateSearch}
                  onChange={(e) => setStateSearch(e.target.value)}
                  placeholder={
                    isHi
                      ? "28 राज्यों और 8 केंद्र शासित प्रदेशों में खोजें..."
                      : "Quick filter 28 States & 8 UTs..."
                  }
                  aria-label={isHi ? "राज्य खोजें" : "Quick filter states and union territories"}
                  className="w-full min-h-[38px] rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              {stateSearch.trim() && (
                <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
                  {filteredStatesList.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-500">
                      {isHi ? "कोई राज्य या यूटी नहीं मिला।" : "No matching state or union territory found."}
                    </p>
                  ) : (
                    filteredStatesList.map((st) => (
                      <button
                        key={st.code}
                        type="button"
                        onClick={() => {
                          handleSelectState(st.name);
                          setStateSearch("");
                        }}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-[#F5F9FF] flex items-center justify-between cursor-pointer"
                      >
                        <span className="font-medium text-[#0F2744]">
                          {localizeStateName(st.name, language)}
                        </span>
                        <span className="text-slate-500">{st.code}</span>
                      </button>
                    ))
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="explorer-state-select"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    {isHi ? "राज्य / केंद्र शासित" : "State / UT"}
                  </label>
                  <select
                    id="explorer-state-select"
                    value={stateObj.name}
                    onChange={(e) => handleSelectState(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {INDIAN_STATES_AND_UTS.map((s) => (
                      <option key={s.code} value={s.name}>
                        {localizeStateName(s.name, language)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="explorer-district-select"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    {isHi ? `जिला (${stateObj.districts.length})` : `District (${stateObj.districts.length})`}
                  </label>
                  <select
                    id="explorer-district-select"
                    value={filters.district}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        district: e.target.value,
                        blockOrMunicipality: "All",
                      }))
                    }
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
                  >
                    <option value="All">{isHi ? "सभी जिले" : "All Districts"}</option>
                    {stateObj.districts.map((d) => (
                      <option key={d} value={d}>
                        {localizeDistrictName(d, language)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Block / Municipality when supported + Rural/Urban */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="explorer-local-body-select"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    {isHi ? "प्रखंड / नगर पालिका" : "Block / Municipality"}
                  </label>
                  <select
                    id="explorer-local-body-select"
                    value={filters.blockOrMunicipality}
                    disabled={localBodies.length === 0}
                    onChange={(e) => {
                      const chosen = localBodies.find(
                        (lb) => lb.name === e.target.value
                      );
                      setFilters((prev) => ({
                        ...prev,
                        blockOrMunicipality: e.target.value,
                        areaType: chosen ? chosen.areaType : prev.areaType,
                      }));
                    }}
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    {filters.district === "All" ? (
                      <option value="All">
                        {isHi ? "पहले एक जिला चुनें" : "Select a district first"}
                      </option>
                    ) : localBodies.length === 0 ? (
                      <option value="All">
                        {isHi ? "अभी मैप नहीं हुआ" : "Not mapped yet"}
                      </option>
                    ) : (
                      <>
                        <option value="All">
                          {isHi
                            ? `सभी प्रखंड / शहरी निकाय (${localBodies.length})`
                            : `All Blocks / ULBs (${localBodies.length})`}
                        </option>
                        {localBodies.map((lb) => (
                          <option key={lb.name} value={lb.name}>
                            {localizeDistrictName(lb.name, language)}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-600 mb-1">
                    {isHi ? "क्षेत्र प्रकार" : "Area Type"}
                  </span>
                  <div
                    className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 min-h-[40px]"
                    role="group"
                    aria-label={isHi ? "क्षेत्र प्रकार चुनें" : "Rural or urban area selector"}
                  >
                    {[
                      { val: "all", en: "Both", hi: "दोनों" },
                      { val: "rural", en: "Rural", hi: "ग्रामीण" },
                      { val: "urban", en: "Urban", hi: "शहरी" },
                    ].map((area) => {
                      const active = filters.areaType === area.val;
                      return (
                        <button
                          key={area.val}
                          type="button"
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              areaType: area.val as "all" | "rural" | "urban",
                            }))
                          }
                          aria-pressed={active}
                          className={`rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-white text-[#0F2744] shadow-sm font-semibold"
                              : "text-slate-600 hover:text-[#0F2744]"
                          }`}
                        >
                          {isHi ? area.hi : area.en}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Key Counts Strip */}
            <dl className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <dt className="text-slate-500">{isHi ? "राज्य योजनाएं" : "State Schemes"}</dt>
                <dd className="mt-0.5 text-base font-bold text-[#0F2744] tabular-nums">
                  {pillars.stateSpecificSchemes.length}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{isHi ? "कुल योजनाएं" : "Total Matching"}</dt>
                <dd className="mt-0.5 text-base font-bold text-[#0F2744] tabular-nums">
                  {filteredSchemes.length}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{isHi ? "मानचित्रित केंद्र" : "Mapped Facilities"}</dt>
                <dd className="mt-0.5 text-base font-bold text-[#0F2744] tabular-nums">
                  {facilitySummary.localFacilities.length}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
            <Link
              href={`/states/${stateProfile.slug}`}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap"
            >
              <span>{isHi ? `${stateLocName} राज्य पृष्ठ खोलें` : `Open ${stateProfile.name} State Page`}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              {filters.district !== "All" ? (
                <Link
                  href={`/states/${stateProfile.slug}/${slugifyPlace(filters.district)}`}
                  className="font-semibold text-[#1D4ED8] hover:underline"
                >
                  {isHi
                    ? `${districtLocName} जिला पृष्ठ खोलें →`
                    : `Open ${filters.district} District Page →`}
                </Link>
              ) : (
                <span className="text-slate-500">
                  {isHi
                    ? "समर्पित पृष्ठ खोलने के लिए एक जिला चुनें"
                    : "Select a district to open its dedicated page"}
                </span>
              )}

              {stateProfile.officialPortal && (
                <a
                  href={stateProfile.officialPortal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#1D4ED8]"
                >
                  <span>{isHi ? "आधिकारिक पोर्टल" : "Official Portal"}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* State 8-Pillar Quick Snapshot */}
      <section
        aria-labelledby="state-pillars-preview"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="state-pillars-preview"
              className="font-display text-lg font-bold text-[#0F2744]"
            >
              {isHi
                ? `${stateLocName} — लाभ एवं संस्थागत अवलोकन`
                : `${stateProfile.name} — Benefits & Institutional Snapshot`}
            </h2>
            <p className="text-xs text-slate-600">
              {isHi
                ? "विभिन्न विभागों, समाज कल्याण, छात्रवृत्ति, स्वास्थ्य सेवा, रोजगार, आवास और कृषि का समर्पित राज्य सारांश।"
                : "Dedicated state overview across departments, welfare, scholarships, healthcare, employment, housing, and agriculture."}
            </p>
          </div>
          <Link
            href={`/states/${stateProfile.slug}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            <span>
              {isHi
                ? `संपूर्ण ${stateLocName} राज्य पृष्ठ देखें`
                : `Explore Full ${stateProfile.name} State Page`}
            </span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <Link
            href={`/states/${stateProfile.slug}#state-schemes`}
            className="rounded-lg border border-slate-200 p-3 hover:border-blue-300 transition-colors"
          >
            <p className="text-slate-500">{isHi ? "राज्य-विशिष्ट योजनाएं" : "State-Specific Schemes"}</p>
            <p className="mt-1 font-display text-lg font-bold text-[#0F2744] tabular-nums">
              {pillars.stateSpecificSchemes.length}
            </p>
          </Link>
          <Link
            href={`/states/${stateProfile.slug}#state-departments`}
            className="rounded-lg border border-slate-200 p-3 hover:border-blue-300 transition-colors"
          >
            <p className="text-slate-500">{isHi ? "राज्य विभाग" : "State Departments"}</p>
            <p className="mt-1 font-display text-lg font-bold text-[#0F2744] tabular-nums">
              {pillars.departments.length}
            </p>
          </Link>
          <Link
            href={`/states/${stateProfile.slug}#public-welfare`}
            className="rounded-lg border border-slate-200 p-3 hover:border-blue-300 transition-colors"
          >
            <p className="text-slate-500">{isHi ? "सार्वजनिक कल्याण सेवाएं" : "Public Welfare Services"}</p>
            <p className="mt-1 font-display text-lg font-bold text-[#0F2744] tabular-nums">
              {pillars.publicWelfareSchemes.length}
            </p>
          </Link>
          <Link
            href={`/states/${stateProfile.slug}#scholarships`}
            className="rounded-lg border border-slate-200 p-3 hover:border-blue-300 transition-colors"
          >
            <p className="text-slate-500">{isHi ? "छात्रवृत्तियां" : "Scholarships"}</p>
            <p className="mt-1 font-display text-lg font-bold text-[#0F2744] tabular-nums">
              {pillars.scholarshipSchemes.length}
            </p>
          </Link>
          <Link
            href={`/states/${stateProfile.slug}#healthcare`}
            className="rounded-lg border border-slate-200 p-3 hover:border-blue-300 transition-colors"
          >
            <p className="text-slate-500">{isHi ? "स्वास्थ्य सुविधाएं व सुरक्षा" : "Healthcare Facilities & Cover"}</p>
            <p className="mt-1 font-display text-lg font-bold text-[#0F2744] tabular-nums">
              {pillars.healthcareFacilities.length} {isHi ? "केंद्र" : "facilities"} · {pillars.healthcareSchemes.length} {isHi ? "योजनाएं" : "schemes"}
            </p>
          </Link>
          <Link
            href={`/states/${stateProfile.slug}#employment`}
            className="rounded-lg border border-slate-200 p-3 hover:border-blue-300 transition-colors"
          >
            <p className="text-slate-500">{isHi ? "रोजगार कार्यक्रम" : "Employment Programs"}</p>
            <p className="mt-1 font-display text-lg font-bold text-[#0F2744] tabular-nums">
              {pillars.employmentSchemes.length}
            </p>
          </Link>
          <Link
            href={`/states/${stateProfile.slug}#housing`}
            className="rounded-lg border border-slate-200 p-3 hover:border-blue-300 transition-colors"
          >
            <p className="text-slate-500">{isHi ? "आवास सहायता" : "Housing Support"}</p>
            <p className="mt-1 font-display text-lg font-bold text-[#0F2744] tabular-nums">
              {pillars.housingSchemes.length}
            </p>
          </Link>
          <Link
            href={`/states/${stateProfile.slug}#agriculture`}
            className="rounded-lg border border-slate-200 p-3 hover:border-blue-300 transition-colors"
          >
            <p className="text-slate-500">{isHi ? "कृषि सहायता" : "Agriculture Assistance"}</p>
            <p className="mt-1 font-display text-lg font-bold text-[#0F2744] tabular-nums">
              {pillars.agricultureSchemes.length}
            </p>
          </Link>
        </div>
      </section>

      {/* Multi-Facet Filters */}
      <LocationFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        departments={availableDepartments}
      />

      {/* Public Facilities Map & List Explorer */}
      <FacilityMapExplorer
        facilities={allFacilities}
        selectedState={stateObj.name}
        selectedDistrict={filters.district}
        selectedBlock={filters.blockOrMunicipality}
        areaType={filters.areaType}
      />

      {/* Filtered Schemes Section */}
      <section aria-labelledby="filtered-schemes-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="filtered-schemes-heading"
              className="font-display text-xl font-bold text-[#0F2744]"
            >
              {isHi
                ? `${filters.district !== "All" ? `${districtLocName}, ${stateLocName}` : stateLocName} में लागू योजनाएं`
                : `Applicable Schemes in ${filters.district !== "All" ? `${filters.district}, ${stateObj.name}` : stateObj.name}`}{" "}
              <span className="tabular-nums text-slate-500 font-normal">
                ({filteredSchemes.length})
              </span>
            </h2>
            <p className="text-xs text-slate-600">
              {isHi
                ? "आपके फ़िल्टर के अनुसार केंद्रीय (अखिल भारतीय) योजनाओं के साथ-साथ सत्यापित राज्य व जिला योजनाएं दिखाई जा रही हैं।"
                : "Showing Central (All-India) programs alongside verified State and District schemes matching your filters."}
            </p>
          </div>
          <Link
            href={`/eligibility?state=${encodeURIComponent(stateObj.name)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50"
          >
            {isHi ? "व्यक्तिगत पात्रता जांचें →" : "Check Personal Eligibility →"}
          </Link>
        </div>

        {filteredSchemes.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#0F2744]">
              {isHi
                ? "वर्तमान स्थान व पात्रता फ़िल्टर से कोई योजना मेल नहीं खाती।"
                : "No schemes match your current combination of location and eligibility filters."}
            </p>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              {isHi
                ? `${stateLocName} में उपलब्ध सभी लाभ देखने के लिए श्रेणी, विभाग या क्षेत्र फ़िल्टर साफ़ करें।`
                : `Try resetting your category, department, target beneficiary, or rural/urban filter to view all Central and State benefits available in ${stateObj.name}.`}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex min-h-[38px] items-center justify-center rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] cursor-pointer"
            >
              {isHi ? "सभी फ़िल्टर हटाएं" : "Clear all filters"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredSchemes.map((s) => (
              <SchemeCard key={s.scheme_id} scheme={s} />
            ))}
          </div>
        )}
      </section>

      {/* District Directory for Selected State */}
      <section
        aria-labelledby="district-directory-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="district-directory-heading"
              className="font-display text-lg font-bold text-[#0F2744] flex items-center gap-2"
            >
              <Building2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {isHi
                  ? `${stateLocName} के जिला पृष्ठ (${stateObj.districts.length})`
                  : `District Pages in ${stateObj.name} (${stateObj.districts.length})`}
              </span>
            </h2>
            <p className="text-xs text-slate-600">
              {isHi
                ? "जिला-स्तरीय योजनाएं, प्रखंड/नगर पालिका कवरेज और सत्यापित नागरिक सेवा स्थल देखने के लिए किसी जिले का चयन करें।"
                : "Select any district to inspect district-level schemes, block/municipality coverage, and verified public-service locations."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {stateObj.districts.map((dist) => {
            const localCount = getSupportedLocalBodies(stateObj.name, dist).length;
            const facCount = allFacilities.filter(
              (f) =>
                !f.isNationalLocator &&
                f.state.toLowerCase() === stateObj.name.toLowerCase() &&
                f.district.toLowerCase() === dist.toLowerCase()
            ).length;

            return (
              <Link
                key={dist}
                href={`/states/${stateProfile.slug}/${slugifyPlace(dist)}`}
                className="rounded-lg border border-slate-200 px-3.5 py-2.5 hover:border-[#1D4ED8] hover:bg-[#F5F9FF] transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F2744] truncate flex items-center gap-1.5">
                    <MapPin className="h-3 w-3 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                    <span className="truncate">{localizeDistrictName(dist, language)}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {facCount > 0
                      ? isHi
                        ? `${facCount} केंद्र`
                        : `${facCount} facilities`
                      : isHi
                      ? "केंद्रीय + राज्य"
                      : "Central + State"}
                    {localCount > 0
                      ? isHi
                        ? ` · ${localCount} निकाय/प्रखंड`
                        : ` · ${localCount} ULB/Blocks`
                      : ""}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
