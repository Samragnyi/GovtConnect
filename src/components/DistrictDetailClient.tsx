"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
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
import { FacilityMapExplorer } from "@/components/FacilityMapExplorer";
import { SchemeCard } from "@/components/SchemeCard";

export function DistrictDetailClient({
  stateProfile,
  districtName,
  schemes,
  serviceCenters,
}: {
  stateProfile: StateProfileMeta;
  districtName: string;
  schemes: Scheme[];
  serviceCenters: ServiceCenter[];
}) {
  const [filters, setFilters] = useState<LocationExplorerFilterState>({
    ...DEFAULT_LOCATION_FILTERS,
    state: stateProfile.name,
    district: districtName,
  });

  const allFacilities = useMemo(
    () => mergePublicFacilities(serviceCenters),
    [serviceCenters]
  );

  const localBodies = useMemo(
    () => getSupportedLocalBodies(stateProfile.name, districtName),
    [stateProfile.name, districtName]
  );

  const stateObj = useMemo(
    () =>
      INDIAN_STATES_AND_UTS.find((s) => s.name === stateProfile.name) ||
      INDIAN_STATES_AND_UTS[0],
    [stateProfile.name]
  );

  const availableDepartments = useMemo(() => {
    const set = new Set<string>();
    for (const s of schemes) {
      if (
        s.state_coverage === "All India" ||
        s.state_coverage.toLowerCase() === stateProfile.name.toLowerCase()
      ) {
        set.add(s.department);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [schemes, stateProfile.name]);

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
      state: stateProfile.name,
      district: districtName,
    });
  }

  return (
    <div className="space-y-8">
      {/* Supported Blocks / Municipalities Summary (only when supported) */}
      {localBodies.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0F2744]">
              Supported Municipalities &amp; CD Blocks in {districtName}
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {localBodies.length} mapped local bodies
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  blockOrMunicipality: "All",
                  areaType: "all",
                }))
              }
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                filters.blockOrMunicipality === "All"
                  ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              All Blocks &amp; Municipalities
            </button>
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
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {lb.name} ({lb.areaType === "urban" ? "Urban" : "Rural"})
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Filters (without State/District dropdowns since locked to this district page) */}
      <LocationFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        departments={availableDepartments}
        showStateSelector={false}
        showDistrictSelector={false}
      />

      {/* District-Level Schemes Section */}
      <section aria-labelledby="district-specific-heading" className="space-y-4">
        <div>
          <h2
            id="district-specific-heading"
            className="font-display text-xl font-bold text-[#0F2744]"
          >
            District &amp; Municipal Schemes in {districtName}{" "}
            <span className="text-slate-500 font-normal tabular-nums">
              ({districtOnlySchemes.length})
            </span>
          </h2>
          <p className="text-xs text-slate-600">
            Programs specifically targeted at {districtName} or administered by local municipal / district authorities.
          </p>
        </div>

        {districtOnlySchemes.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600 leading-relaxed">
            No district-exclusive pilot schemes are currently isolated for{" "}
            <strong>{districtName}</strong> under your active filters. State-level{" "}
            {stateProfile.name} and Central Government schemes applicable in {districtName} are listed below.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {districtOnlySchemes.map((s) => (
              <SchemeCard key={s.scheme_id} scheme={s} />
            ))}
          </div>
        )}
      </section>

      {/* Verified Public-Service Locations (Map & List Views) */}
      <FacilityMapExplorer
        facilities={allFacilities}
        selectedState={stateProfile.name}
        selectedDistrict={districtName}
        selectedBlock={filters.blockOrMunicipality}
        areaType={filters.areaType}
        title={`Verified Public-Service Locations in ${districtName}`}
      />

      {/* Applicable State & Central Schemes */}
      <section aria-labelledby="district-applicable-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="district-applicable-heading"
              className="font-display text-xl font-bold text-[#0F2744]"
            >
              {stateProfile.name} State &amp; Central Schemes Available in{" "}
              {districtName}{" "}
              <span className="text-slate-500 font-normal tabular-nums">
                ({stateAndCentralSchemes.length})
              </span>
            </h2>
            <p className="text-xs text-slate-600">
              All statewide and national benefits citizens in {districtName} can apply for based on eligibility.
            </p>
          </div>
          <Link
            href={`/eligibility?state=${encodeURIComponent(stateProfile.name)}&district=${encodeURIComponent(districtName)}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
          >
            <span>Check Eligibility for {districtName}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {stateAndCentralSchemes.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center space-y-2.5">
            <p className="text-sm font-semibold text-[#0F2744]">
              No State or Central schemes match your current filter combination.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex min-h-[38px] items-center rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {stateAndCentralSchemes.map((s) => (
              <SchemeCard key={s.scheme_id} scheme={s} />
            ))}
          </div>
        )}
      </section>

      {/* Switch to Nearby Districts */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h3 className="font-display text-sm font-bold text-[#0F2744]">
          Other Districts in {stateProfile.name}
        </h3>
        <div className="flex flex-wrap gap-2">
          {stateObj.districts
            .filter((d) => d !== districtName)
            .map((d) => (
              <Link
                key={d}
                href={`/states/${stateProfile.slug}/${slugifyPlace(d)}`}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
              >
                {d}
              </Link>
            ))}
        </div>
      </section>
    </div>
  );
}
