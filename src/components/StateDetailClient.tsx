"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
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
  localizeScheme,
  localizeStateName,
  localizeStateProfile,
} from "@/lib/locales/helpers";

function CompactSchemeList({
  schemes,
  emptyNote,
}: {
  schemes: Scheme[];
  emptyNote: string;
}) {
  const { language } = useApp();
  const isHi = language === "hi";

  if (schemes.length === 0) {
    return (
      <p className="text-xs text-slate-600 leading-relaxed">{emptyNote}</p>
    );
  }
  return (
    <ul className="divide-y divide-slate-100 border-t border-slate-100">
      {schemes.map((rawS) => {
        const s = localizeScheme(rawS, language);
        return (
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
                {localizeOption("governmentLevel", s.government_level, language)} · {s.department} · {s.financial_assistance}
              </p>
            </div>
            <Link
              href={`/schemes/${s.slug}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
            >
              <span>{isHi ? "विवरण देखें" : "View Details"}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function StateDetailClient({
  stateProfile: rawProfile,
  schemes: initialSchemes,
  serviceCenters,
}: {
  stateProfile: StateProfileMeta;
  schemes: Scheme[];
  serviceCenters: ServiceCenter[];
}) {
  const { language } = useApp();
  const isHi = language === "hi";

  const stateProfile = useMemo(
    () => localizeStateProfile(rawProfile, language),
    [rawProfile, language]
  );

  const [filters, setFilters] = useState<LocationExplorerFilterState>({
    ...DEFAULT_LOCATION_FILTERS,
    state: rawProfile.name,
    district: "All",
  });

  const stateObj = useMemo(
    () =>
      INDIAN_STATES_AND_UTS.find((s) => s.name === rawProfile.name) ||
      INDIAN_STATES_AND_UTS[0],
    [rawProfile.name]
  );

  const allFacilities = useMemo(
    () => mergePublicFacilities(serviceCenters),
    [serviceCenters]
  );

  const availableDepartments = useMemo(() => {
    const set = new Set<string>();
    for (const s of initialSchemes) {
      if (
        s.state_coverage === "All India" ||
        s.state_coverage.toLowerCase() === rawProfile.name.toLowerCase()
      ) {
        set.add(s.department);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [initialSchemes, rawProfile.name]);

  const filteredSchemes = useMemo(
    () => filterSchemesByLocationAndFacets(initialSchemes, filters),
    [initialSchemes, filters]
  );

  const pillars = useMemo(
    () => buildStateEightPillars(rawProfile, initialSchemes, allFacilities),
    [rawProfile, initialSchemes, allFacilities]
  );

  function handleResetFilters() {
    setFilters({
      ...DEFAULT_LOCATION_FILTERS,
      state: rawProfile.name,
      district: "All",
    });
  }

  const dispStateName = localizeStateName(rawProfile.name, language);

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2">
        <Link href="/states" className="hover:text-[#1D4ED8] hover:underline">
          {isHi ? "राज्य एवं जिला एक्सप्लोरर" : "State & District Explorer"}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-[#0F2744]">{dispStateName}</span>
      </nav>

      {/* State Header */}
      <header className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs text-slate-600">
              {stateProfile.type} · {stateProfile.region} {isHi ? "भारत" : "India"} · {isHi ? "राजधानी:" : "Capital:"} {stateProfile.capital} ·{" "}
              <strong className="text-[#1D4ED8] font-medium">
                {stateProfile.pilotStatus}
              </strong>
            </p>
            <h1 className="font-display text-3xl font-bold text-[#0F2744] text-balance">
              {dispStateName} — {isHi ? "सरकारी लाभ एवं नागरिक सेवाएं" : "Government Benefits & Public Services"}
            </h1>
            <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
              {stateProfile.overview}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            {rawProfile.officialPortal && (
              <a
                href={rawProfile.officialPortal}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] max-w-full items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors"
              >
                <span className="truncate">{stateProfile.officialPortalLabel}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}
            <Link
              href={`/eligibility?state=${encodeURIComponent(rawProfile.name)}`}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 whitespace-nowrap"
            >
              {isHi ? "पात्रता जांचें" : "Check Eligibility"}
            </Link>
          </div>
        </div>
      </header>

      {/* Eight Core Pillars Grid */}
      <section
        aria-labelledby="eight-pillars-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2
              id="eight-pillars-heading"
              className="font-display text-xl font-bold text-[#0F2744]"
            >
              {dispStateName} — {isHi ? "8 मुख्य संस्थागत एवं कल्याण स्तंभ" : "8 Core Institutional & Welfare Pillars"}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {isHi
                ? "राज्य विभागों, समाज कल्याण, छात्रवृत्ति, स्वास्थ्य सेवा, रोजगार, आवास और कृषि का आधिकारिक विवरण।"
                : "Structured overview across state departments, public welfare, scholarships, health coverage, employment, housing, and agriculture."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pillar 1: State-Specific Schemes */}
          <div id="state-schemes" className="space-y-3 rounded-lg border border-slate-100 p-4 bg-slate-50/40">
            <h3 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
              <Landmark className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {isHi ? "1. राज्य-विशिष्ट योजनाएं" : "1. State-Specific Schemes"} ({pillars.stateSpecificSchemes.length})
              </span>
            </h3>
            <CompactSchemeList
              schemes={pillars.stateSpecificSchemes}
              emptyNote={
                isHi
                  ? `इस निर्देशिका में ${dispStateName} की कोई राज्य-विशिष्ट योजना अभी सूचीबद्ध नहीं है। नीचे अखिल भारतीय लाभ देखें।`
                  : `No dedicated state schemes currently seeded for ${dispStateName}. Inspect All-India Central benefits below.`
              }
            />
          </div>

          {/* Pillar 2: State Departments */}
          <div id="state-departments" className="space-y-3 rounded-lg border border-slate-100 p-4 bg-slate-50/40">
            <h3 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {isHi ? "2. राज्य विभाग" : "2. State Government Departments"} ({pillars.departments.length})
              </span>
            </h3>
            {pillars.departments.length === 0 ? (
              <p className="text-xs text-slate-600 leading-relaxed">
                {isHi
                  ? `केंद्रीय योजनाओं के अतिरिक्त ${dispStateName} के विभागीय रिकॉर्ड अभी सीडिंग प्रक्रिया में हैं।`
                  : `Department catalog for ${dispStateName} is expanding beyond national central schemes.`}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 border-t border-slate-100 text-xs">
                {pillars.departments.map((d) => (
                  <li key={d.name} className="py-2.5 flex items-center justify-between gap-2">
                    <span className="font-medium text-[#0F2744]">{d.name}</span>
                    <span className="text-slate-500 tabular-nums">
                      {(d.schemeCount ?? initialSchemes.filter((s) => s.department === d.name).length)} {isHi ? "योजनाएं" : "schemes"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Pillar 3: Public Welfare Services */}
          <div id="public-welfare" className="space-y-3 rounded-lg border border-slate-100 p-4 bg-slate-50/40">
            <h3 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {isHi ? "3. सार्वजनिक कल्याण सेवाएं" : "3. Public Welfare Services"} ({pillars.publicWelfareSchemes.length})
              </span>
            </h3>
            <CompactSchemeList
              schemes={pillars.publicWelfareSchemes}
              emptyNote={
                isHi
                  ? "इस राज्य के लिए कोई समर्पित सामाजिक सुरक्षा योजना सूचीबद्ध नहीं है।"
                  : "No state-specific social welfare programs documented yet."
              }
            />
          </div>

          {/* Pillar 4: Scholarships */}
          <div id="scholarships" className="space-y-3 rounded-lg border border-slate-100 p-4 bg-slate-50/40">
            <h3 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {isHi ? "4. छात्रवृत्ति एवं शिक्षा सहायता" : "4. Scholarships & Education Pathways"} ({pillars.scholarshipSchemes.length})
              </span>
            </h3>
            <CompactSchemeList
              schemes={pillars.scholarshipSchemes}
              emptyNote={
                isHi
                  ? "वर्तमान में कोई समर्पित राज्य छात्रवृत्ति प्रविष्टि नहीं है।"
                  : "No dedicated state scholarships recorded yet."
              }
            />
          </div>

          {/* Pillar 5: Healthcare */}
          <div id="healthcare" className="space-y-3 rounded-lg border border-slate-100 p-4 bg-slate-50/40">
            <h3 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
              <Hospital className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {isHi ? "5. स्वास्थ्य सुविधाएं एवं सुरक्षा" : "5. Healthcare Facilities & Cover"}
              </span>
            </h3>
            <div className="space-y-2">
              <p className="text-xs text-slate-600">
                {isHi
                  ? `${pillars.healthcareFacilities.length} सत्यापित सरकारी अस्पताल केंद्र · ${pillars.healthcareSchemes.length} स्वास्थ्य योजनाएं`
                  : `${pillars.healthcareFacilities.length} verified government hospital locations · ${pillars.healthcareSchemes.length} state/central health schemes`}
              </p>
              <CompactSchemeList
                schemes={pillars.healthcareSchemes}
                emptyNote={isHi ? "कोई विशिष्ट राज्य स्वास्थ्य योजना नहीं मिली।" : "No specific state healthcare schemes recorded."}
              />
            </div>
          </div>

          {/* Pillar 6: Employment */}
          <div id="employment" className="space-y-3 rounded-lg border border-slate-100 p-4 bg-slate-50/40">
            <h3 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {isHi ? "6. रोजगार एवं आजीविका कार्यक्रम" : "6. Employment & Livelihood Programs"} ({pillars.employmentSchemes.length})
              </span>
            </h3>
            <CompactSchemeList
              schemes={pillars.employmentSchemes}
              emptyNote={isHi ? "कोई समर्पित राज्य रोजगार कार्यक्रम नहीं मिला।" : "No dedicated state employment programs recorded."}
            />
          </div>

          {/* Pillar 7: Housing */}
          <div id="housing" className="space-y-3 rounded-lg border border-slate-100 p-4 bg-slate-50/40">
            <h3 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
              <Home className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {isHi ? "7. आवास एवं ग्रामीण आश्रय सहायता" : "7. Housing & Rural Shelter Support"} ({pillars.housingSchemes.length})
              </span>
            </h3>
            <CompactSchemeList
              schemes={pillars.housingSchemes}
              emptyNote={isHi ? "कोई समर्पित राज्य आवास योजना नहीं मिली।" : "No dedicated state housing programs recorded."}
            />
          </div>

          {/* Pillar 8: Agriculture */}
          <div id="agriculture" className="space-y-3 rounded-lg border border-slate-100 p-4 bg-slate-50/40">
            <h3 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
              <Sprout className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                {isHi ? "8. कृषि एवं कृषक कल्याण सहायता" : "8. Agriculture & Farmer Welfare"} ({pillars.agricultureSchemes.length})
              </span>
            </h3>
            <CompactSchemeList
              schemes={pillars.agricultureSchemes}
              emptyNote={isHi ? "कोई समर्पित राज्य कृषि योजना नहीं मिली।" : "No dedicated state agriculture schemes recorded."}
            />
          </div>
        </div>
      </section>

      {/* District Navigator Strip */}
      <section
        aria-labelledby="districts-navigator-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="districts-navigator-heading"
              className="font-display text-lg font-bold text-[#0F2744]"
            >
              {isHi
                ? `${dispStateName} के जिले (${stateObj.districts.length})`
                : `Districts in ${rawProfile.name} (${stateObj.districts.length})`}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {isHi
                ? "जिला-स्तरीय योजनाएं, सुविधा केंद्र और प्रखंड कवरेज देखने के लिए किसी जिले पर क्लिक करें।"
                : "Select any district below to inspect district-level public facilities, block mapping, and local schemes."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
          {stateObj.districts.map((d) => (
            <Link
              key={d}
              href={`/states/${rawProfile.slug}/${slugifyPlace(d)}`}
              className="rounded-lg border border-slate-200 px-3 py-2 text-[#0F2744] font-medium hover:border-[#1D4ED8] hover:bg-[#F5F9FF] transition-colors truncate"
            >
              {localizeDistrictName(d, language)}
            </Link>
          ))}
        </div>
      </section>

      {/* Filter and Facilities Map */}
      <LocationFiltersBar
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        departments={availableDepartments}
        showStateSelector={false}
      />

      <FacilityMapExplorer
        facilities={allFacilities}
        selectedState={rawProfile.name}
        selectedDistrict={filters.district}
        selectedBlock={filters.blockOrMunicipality}
        areaType={filters.areaType}
        title={isHi ? `${dispStateName} में सार्वजनिक सुविधाएं` : `Public Facilities in ${rawProfile.name}`}
      />

      {/* Schemes Grid */}
      <section aria-labelledby="all-schemes-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="all-schemes-heading"
              className="font-display text-xl font-bold text-[#0F2744]"
            >
              {isHi
                ? `${dispStateName} में लागू सरकारी योजनाएं (${filteredSchemes.length})`
                : `Government Schemes Applicable in ${rawProfile.name} (${filteredSchemes.length})`}
            </h2>
            <p className="text-xs text-slate-600">
              {isHi
                ? "आपके चयनित फ़िल्टर के अनुसार केंद्रीय और राज्य योजनाएं।"
                : "Central (All-India) and verified State schemes matching your active filters."}
            </p>
          </div>
        </div>

        {filteredSchemes.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#0F2744]">
              {isHi ? "कोई योजना मेल नहीं खाती।" : "No schemes match your selected filters."}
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
    </div>
  );
}
