"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowRight, Building2, MapPin } from "lucide-react";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/geography";
import {
  getSupportedLocalBodies,
  mergePublicFacilities,
  slugifyPlace,
  type StateProfileMeta,
} from "@/lib/constants/location-explorer";
import {
  DEFAULT_LOCATION_FILTERS,
  filterSchemesByLocationAndFacets,
  type LocationExplorerFilterState,
} from "@/lib/location-filtering";
import type { Scheme, ServiceCenter } from "@/lib/types";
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
  localizeStateName,
  localizeStateProfile,
} from "@/lib/locales/helpers";

export function DistrictDetailClient({
  stateProfile: rawProfile,
  districtName,
  schemes,
  serviceCenters,
}: {
  stateProfile: StateProfileMeta;
  districtName: string;
  schemes: Scheme[];
  serviceCenters: ServiceCenter[];
}) {
  const { language } = useApp();
  const isHi = language === "hi";

  const stateProfile = useMemo(
    () => localizeStateProfile(rawProfile, language),
    [rawProfile, language]
  );

  const dispState = localizeStateName(rawProfile.name, language);
  const dispDistrict = localizeDistrictName(districtName, language);

  const [filters, setFilters] = useState<LocationExplorerFilterState>({
    ...DEFAULT_LOCATION_FILTERS,
    state: rawProfile.name,
    district: districtName,
  });

  const allFacilities = useMemo(
    () => mergePublicFacilities(serviceCenters),
    [serviceCenters]
  );

  const localBodies = useMemo(
    () => getSupportedLocalBodies(rawProfile.name, districtName),
    [rawProfile.name, districtName]
  );

  const stateObj = useMemo(
    () =>
      INDIAN_STATES_AND_UTS.find((s) => s.name === rawProfile.name) ||
      INDIAN_STATES_AND_UTS[0],
    [rawProfile.name]
  );

  const availableDepartments = useMemo(() => {
    const set = new Set<string>();
    for (const s of schemes) {
      if (
        s.state_coverage === "All India" ||
        s.state_coverage.toLowerCase() === rawProfile.name.toLowerCase()
      ) {
        set.add(s.department);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [schemes, rawProfile.name]);

  const filteredSchemes = useMemo(
    () => filterSchemesByLocationAndFacets(schemes, filters),
    [schemes, filters]
  );

  const districtOnlySchemes = useMemo(
    () =>
      filteredSchemes.filter(
        (s) =>
          s.government_level === "District" ||
          s.government_level === "Local" ||
          (!s.district_coverage.toLowerCase().startsWith("all") &&
            s.district_coverage.toLowerCase().includes(districtName.toLowerCase()))
      ),
    [filteredSchemes, districtName]
  );

  const stateAndCentralSchemes = useMemo(
    () =>
      filteredSchemes.filter(
        (s) => !districtOnlySchemes.some((d) => d.scheme_id === s.scheme_id)
      ),
    [filteredSchemes, districtOnlySchemes]
  );

  function handleResetFilters() {
    setFilters({
      ...DEFAULT_LOCATION_FILTERS,
      state: rawProfile.name,
      district: districtName,
    });
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs text-slate-500 flex flex-wrap items-center gap-2"
      >
        <Link href="/states" className="hover:text-[#1D4ED8] hover:underline">
          {isHi ? "राज्य एवं जिला एक्सप्लोरर" : "State & District Explorer"}
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/states/${rawProfile.slug}`}
          className="hover:text-[#1D4ED8] hover:underline"
        >
          {dispState}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-[#0F2744]">{dispDistrict}</span>
      </nav>

      {/* District Header */}
      <header className="rounded-xl border border-slate-200 bg-white p-6 space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs text-slate-600">
              {dispDistrict} {isHi ? "जिला" : "District"} · {dispState} ({stateProfile.type}) ·{" "}
              {localBodies.length > 0
                ? isHi
                  ? `${localBodies.length} मैप किए गए स्थानीय निकाय`
                  : `${localBodies.length} mapped local bodies`
                : isHi
                ? "प्रखंड/नगर पालिका मैपिंग विस्तारित हो रही है"
                : "Block/Municipality mapping expanding"}
            </p>
            <h1 className="font-display text-3xl font-bold text-[#0F2744] text-balance">
              {dispDistrict}, {dispState} — {isHi ? "स्थानीय योजनाएं एवं सुविधाएं" : "Local Schemes & Facilities"}
            </h1>
            <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
              {isHi
                ? `${dispDistrict} में जिला-स्तरीय पहल, राज्य व केंद्रीय लाभ, और सत्यापित सार्वजनिक सेवा केंद्रों की समीक्षा करें।`
                : `Review district-level initiatives, State and Central government benefits, and verified public-service locations in ${districtName}.`}
            </p>
          </div>

          <Link
            href={`/states/${rawProfile.slug}`}
            className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {isHi ? `${dispState} अवलोकन पर वापस जाएं` : `Back to ${rawProfile.name} Overview`}
          </Link>
        </div>
      </header>

      {/* Local Bodies Quick Chips */}
      {localBodies.length > 0 && (
        <section
          aria-labelledby="local-bodies-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="local-bodies-heading"
              className="font-display text-sm font-bold text-[#0F2744]"
            >
              {isHi
                ? `${dispDistrict} में प्रखंड एवं नगर पालिकाएं (${localBodies.length})`
                : `Blocks & Municipalities Mapped in ${districtName} (${localBodies.length})`}
            </h2>
            {filters.blockOrMunicipality !== "All" && (
              <button
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    blockOrMunicipality: "All",
                  }))
                }
                className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                {isHi ? "सभी प्रखंड दिखाएं" : "Show all blocks"}
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {localBodies.map((lb) => {
              const active = filters.blockOrMunicipality === lb.name;
              return (
                <button
                  key={lb.name}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      blockOrMunicipality: lb.name,
                      areaType: lb.areaType,
                    }))
                  }
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-[#0F2744] bg-[#0F2744] text-white"
                      : "border-slate-200 bg-slate-50 text-[#0F2744] hover:bg-white hover:border-blue-300"
                  }`}
                >
                  <span>{localizeDistrictName(lb.name, language)}</span>{" "}
                  <span className="opacity-80 text-[11px]">
                    ({isHi ? (lb.areaType === "urban" ? "शहरी" : "ग्रामीण") : lb.areaType})
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Location Filter Toolbar */}
      <LocationFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        departments={availableDepartments}
        showStateSelector={false}
        showDistrictSelector={false}
      />

      {/* Facilities Map */}
      <FacilityMapExplorer
        facilities={allFacilities}
        selectedState={rawProfile.name}
        selectedDistrict={districtName}
        selectedBlock={filters.blockOrMunicipality}
        areaType={filters.areaType}
        title={isHi ? `${dispDistrict} में सार्वजनिक सुविधाएं` : `Public Facilities in ${districtName}`}
      />

      {/* District-Specific Schemes */}
      {districtOnlySchemes.length > 0 && (
        <section aria-labelledby="district-schemes-heading" className="space-y-4">
          <div>
            <h2
              id="district-schemes-heading"
              className="font-display text-lg font-bold text-[#0F2744]"
            >
              {isHi
                ? `${dispDistrict}-विशिष्ट योजनाएं (${districtOnlySchemes.length})`
                : `${districtName}-Specific Schemes (${districtOnlySchemes.length})`}
            </h2>
            <p className="text-xs text-slate-600">
              {isHi
                ? "विशेष रूप से इस जिले या इसके स्थानीय निकायों के लिए लक्षित योजनाएं।"
                : "Schemes specifically targeted to this district or local administration."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {districtOnlySchemes.map((s) => (
              <SchemeCard key={s.scheme_id} scheme={s} />
            ))}
          </div>
        </section>
      )}

      {/* State & Central Schemes in District */}
      <section aria-labelledby="state-schemes-heading" className="space-y-4">
        <div>
          <h2
            id="state-schemes-heading"
            className="font-display text-lg font-bold text-[#0F2744]"
          >
            {isHi
              ? `${dispDistrict} में उपलब्ध राज्य एवं केंद्रीय योजनाएं (${stateAndCentralSchemes.length})`
              : `State & Central Schemes Active in ${districtName} (${stateAndCentralSchemes.length})`}
          </h2>
          <p className="text-xs text-slate-600">
            {isHi
              ? "अखिल भारतीय और राज्यव्यापी योजनाएं जो इस जिले के निवासियों के लिए भी खुली हैं।"
              : "All-India and state-level public programs open to eligible residents in this district."}
          </p>
        </div>

        {stateAndCentralSchemes.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#0F2744]">
              {isHi ? "कोई योजना मेल नहीं खाती।" : "No schemes match your active filters."}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex min-h-[38px] items-center justify-center rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] cursor-pointer"
            >
              {isHi ? "फ़िल्टर साफ़ करें" : "Clear filters"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stateAndCentralSchemes.map((s) => (
              <SchemeCard key={s.scheme_id} scheme={s} />
            ))}
          </div>
        )}
      </section>

      {/* Other Districts Quick Navigator */}
      <section
        aria-labelledby="other-districts-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
      >
        <h2
          id="other-districts-heading"
          className="font-display text-sm font-bold text-[#0F2744]"
        >
          {isHi ? `${dispState} के अन्य जिले` : `Other Districts in ${rawProfile.name}`}
        </h2>
        <div className="flex flex-wrap gap-2 text-xs">
          {stateObj.districts
            .filter((d) => d.toLowerCase() !== districtName.toLowerCase())
            .map((d) => (
              <Link
                key={d}
                href={`/states/${rawProfile.slug}/${slugifyPlace(d)}`}
                className="rounded-md border border-slate-200 px-2.5 py-1 text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
              >
                {localizeDistrictName(d, language)}
              </Link>
            ))}
        </div>
      </section>
    </div>
  );
}
