"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Building2,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  Home,
  Hospital,
  Landmark,
  MapPin,
  Sprout,
} from "lucide-react";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/geography";
import {
  getSupportedLocalBodies,
  mergePublicFacilities,
  slugifyPlace,
  type StateProfileMeta,
} from "@/lib/constants/location-explorer";
import {
  DEFAULT_LOCATION_FILTERS,
  buildStateEightPillars,
  filterSchemesByLocationAndFacets,
  type LocationExplorerFilterState,
} from "@/lib/location-filtering";
import type { Scheme, ServiceCenter } from "@/lib/types";
import { LocationFiltersBar } from "@/components/LocationFiltersBar";
import { FacilityMapExplorer } from "@/components/FacilityMapExplorer";
import { SchemeCard } from "@/components/SchemeCard";

function CompactSchemeList({
  schemes,
  emptyNote,
}: {
  schemes: Scheme[];
  emptyNote: string;
}) {
  if (schemes.length === 0) {
    return (
      <p className="text-xs text-slate-600 leading-relaxed">{emptyNote}</p>
    );
  }
  return (
    <ul className="divide-y divide-slate-100 border-t border-slate-100">
      {schemes.map((s) => (
        <li
          key={s.scheme_id}
          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <div className="min-w-0">
            <Link
              href={`/schemes/${s.slug}`}
              className="text-sm font-semibold text-[#0F2744] hover:text-[#1D4ED8] block"
            >
              {s.name}
            </Link>
            <p className="mt-0.5 text-xs text-slate-600">
              {s.government_level} · {s.department} · {s.financial_assistance}
            </p>
          </div>
          <Link
            href={`/schemes/${s.slug}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function StateDetailClient({
  stateProfile,
  schemes,
  serviceCenters,
}: {
  stateProfile: StateProfileMeta;
  schemes: Scheme[];
  serviceCenters: ServiceCenter[];
}) {
  const [filters, setFilters] = useState<LocationExplorerFilterState>({
    ...DEFAULT_LOCATION_FILTERS,
    state: stateProfile.name,
    district: "All",
  });

  const stateObj = useMemo(
    () =>
      INDIAN_STATES_AND_UTS.find((s) => s.name === stateProfile.name) ||
      INDIAN_STATES_AND_UTS[0],
    [stateProfile.name]
  );

  const allFacilities = useMemo(
    () => mergePublicFacilities(serviceCenters),
    [serviceCenters]
  );

  const pillars = useMemo(
    () => buildStateEightPillars(stateProfile, schemes, allFacilities),
    [stateProfile, schemes, allFacilities]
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

  function handleResetFilters() {
    setFilters({
      ...DEFAULT_LOCATION_FILTERS,
      state: stateProfile.name,
      district: "All",
    });
  }

  return (
    <div className="space-y-8">
      {/* Quick In-Page Jump Links for the 8 Required State Pillars */}
      <nav
        aria-label="State guide sections"
        className="flex flex-wrap items-center gap-2 border-y border-slate-200 py-3 text-xs font-medium"
      >
        <a href="#state-schemes" className="text-[#1D4ED8] hover:underline whitespace-nowrap">
          State-Specific Schemes
        </a>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <a href="#state-departments" className="text-[#1D4ED8] hover:underline whitespace-nowrap">
          Departments
        </a>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <a href="#public-welfare" className="text-[#1D4ED8] hover:underline whitespace-nowrap">
          Public Welfare
        </a>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <a href="#scholarships" className="text-[#1D4ED8] hover:underline whitespace-nowrap">
          Scholarships
        </a>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <a href="#healthcare" className="text-[#1D4ED8] hover:underline whitespace-nowrap">
          Healthcare Facilities
        </a>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <a href="#employment" className="text-[#1D4ED8] hover:underline whitespace-nowrap">
          Employment Programs
        </a>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <a href="#housing" className="text-[#1D4ED8] hover:underline whitespace-nowrap">
          Housing Support
        </a>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <a href="#agriculture" className="text-[#1D4ED8] hover:underline whitespace-nowrap">
          Agriculture Assistance
        </a>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <a href="#districts" className="text-[#1D4ED8] hover:underline whitespace-nowrap">
          Districts ({stateObj.districts.length})
        </a>
      </nav>

      {/* Multi-Facet Filter Controls */}
      <LocationFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        departments={availableDepartments}
        showStateSelector={false}
      />

      {/* Interactive Filtered Results */}
      <section aria-labelledby="state-filtered-results" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="state-filtered-results"
            className="font-display text-xl font-bold text-[#0F2744]"
          >
            Filtered Schemes in{" "}
            {filters.district !== "All"
              ? `${filters.district}, ${stateProfile.name}`
              : stateProfile.name}{" "}
            <span className="text-slate-500 font-normal tabular-nums">
              ({filteredSchemes.length})
            </span>
          </h2>
          {filters.district !== "All" && (
            <Link
              href={`/states/${stateProfile.slug}/${slugifyPlace(filters.district)}`}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Open {filters.district} District Page →
            </Link>
          )}
        </div>

        {filteredSchemes.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center space-y-2.5">
            <p className="text-sm font-semibold text-[#0F2744]">
              No schemes match your selected filters in {stateProfile.name}.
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
            {filteredSchemes.map((s) => (
              <SchemeCard key={s.scheme_id} scheme={s} />
            ))}
          </div>
        )}
      </section>

      {/* 8 Dedicated State Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. State-Specific Schemes */}
        <section
          id="state-schemes"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3"
        >
          <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>
              01. State-Specific Schemes ({pillars.stateSpecificSchemes.length})
            </span>
          </h2>
          <CompactSchemeList
            schemes={pillars.stateSpecificSchemes}
            emptyNote={`State-specific schemes for ${stateProfile.name} are progressively being verified and onboarded. Central Government schemes below remain applicable nationwide.`}
          />
        </section>

        {/* 2. State Government Departments */}
        <section
          id="state-departments"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3"
        >
          <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
            <Landmark className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>
              02. State Government Departments ({pillars.departments.length})
            </span>
          </h2>
          {pillars.departments.length === 0 ? (
            <p className="text-xs text-slate-600">
              Official department links for {stateProfile.name} are being cataloged. Use the primary state portal link above for verified directories.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100">
              {pillars.departments.map((dept) => (
                <li
                  key={dept.name}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0F2744]">
                      {dept.name}
                    </p>
                    <p className="text-xs text-slate-600">{dept.focus}</p>
                  </div>
                  {dept.officialUrl && (
                    <a
                      href={dept.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>Portal</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 3. Public Welfare Services */}
        <section
          id="public-welfare"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3"
        >
          <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
            <HeartHandshake className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>
              03. Public Welfare Services ({pillars.publicWelfareSchemes.length})
            </span>
          </h2>
          <CompactSchemeList
            schemes={pillars.publicWelfareSchemes}
            emptyNote="No public welfare entries matched."
          />
        </section>

        {/* 4. Scholarships */}
        <section
          id="scholarships"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3"
        >
          <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>04. Scholarships ({pillars.scholarshipSchemes.length})</span>
          </h2>
          <CompactSchemeList
            schemes={pillars.scholarshipSchemes}
            emptyNote="Check National Scholarship Portal (NSP) for Central scholarships."
          />
        </section>

        {/* 5. Healthcare Facilities & Health Schemes */}
        <section
          id="healthcare"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3"
        >
          <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
            <Hospital className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>
              05. Healthcare Facilities ({pillars.healthcareFacilities.length}) &amp; Cover ({pillars.healthcareSchemes.length})
            </span>
          </h2>

          {pillars.healthcareFacilities.length > 0 ? (
            <ul className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
              {pillars.healthcareFacilities.map((fac) => (
                <li key={fac.id} className="py-2.5 space-y-0.5">
                  <p className="font-semibold text-[#0F2744]">{fac.name}</p>
                  <p className="text-slate-600">{fac.address}</p>
                  <p className="text-slate-500">
                    Hours: {fac.openingHours} · Source: {fac.sourceName}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-600">
              Verified state hospital street addresses are not yet mapped for {stateProfile.name}. GovtConnect does not invent facility locations—check your state health portal for verified empaneled hospitals.
            </p>
          )}

          <CompactSchemeList
            schemes={pillars.healthcareSchemes}
            emptyNote="No healthcare assurance schemes listed."
          />
        </section>

        {/* 6. Employment Programs */}
        <section
          id="employment"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3"
        >
          <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>06. Employment Programs ({pillars.employmentSchemes.length})</span>
          </h2>
          <CompactSchemeList
            schemes={pillars.employmentSchemes}
            emptyNote="Check National Career Service & PMKVY."
          />
        </section>

        {/* 7. Housing Support */}
        <section
          id="housing"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3"
        >
          <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
            <Home className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>07. Housing Support ({pillars.housingSchemes.length})</span>
          </h2>
          <CompactSchemeList
            schemes={pillars.housingSchemes}
            emptyNote="Verify PMAY Urban/Gramin eligibility via local ULB or Gram Panchayat."
          />
        </section>

        {/* 8. Agriculture Assistance */}
        <section
          id="agriculture"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3"
        >
          <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
            <Sprout className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>08. Agriculture Assistance ({pillars.agricultureSchemes.length})</span>
          </h2>
          <CompactSchemeList
            schemes={pillars.agricultureSchemes}
            emptyNote="Check PM-KISAN and State Agriculture Department."
          />
        </section>
      </div>

      {/* State Facility Map & List Explorer */}
      <FacilityMapExplorer
        facilities={allFacilities}
        selectedState={stateProfile.name}
        selectedDistrict={filters.district}
        selectedBlock={filters.blockOrMunicipality}
        areaType={filters.areaType}
        title={`Verified Public Facilities in ${
          filters.district !== "All"
            ? `${filters.district}, ${stateProfile.name}`
            : stateProfile.name
        }`}
      />

      {/* District Directory */}
      <section
        id="districts"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F2744]">
            Districts in {stateProfile.name} ({stateObj.districts.length})
          </h2>
          <p className="text-xs text-slate-600">
            Open any district page to inspect district-level schemes, block or municipal bodies (where mapped), and verified public facilities.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {stateObj.districts.map((dist) => {
            const localCount = getSupportedLocalBodies(stateProfile.name, dist).length;
            const facCount = allFacilities.filter(
              (f) =>
                !f.isNationalLocator &&
                f.state.toLowerCase() === stateProfile.name.toLowerCase() &&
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
                    <span className="truncate">{dist}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {facCount > 0 ? `${facCount} verified facilities` : "Central + State schemes"}
                    {localCount > 0 ? ` · ${localCount} ULB/Blocks` : ""}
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
