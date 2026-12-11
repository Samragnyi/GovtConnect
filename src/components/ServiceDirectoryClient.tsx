"use client";

import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileText,
  Landmark,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  Wallet,
} from "lucide-react";
import { INDIAN_STATES_AND_UTS, getDistrictsForState } from "@/lib/constants/geography";
import {
  getSupportedLocalBodies,
  mergePublicFacilities,
  type PublicFacilityType,
} from "@/lib/constants/location-explorer";
import {
  PUBLIC_SERVICES,
  SERVICE_CATEGORIES,
  SERVICE_CATEGORY_MAP,
  type PublicServiceItem,
  type ServiceCategorySlug,
} from "@/lib/constants/public-services";
import type { ServiceCenter } from "@/lib/types";
import { FacilityMapExplorer } from "@/components/FacilityMapExplorer";
import { useApp } from "@/components/AppProvider";
import type { AreaTypeFilter } from "@/lib/location-filtering";

interface ServiceDirectorySnapshot {
  q: string;
  category: "All" | ServiceCategorySlug;
  govLevel: "All" | "Central" | "State" | "Local";
  facilityState: string;
  facilityDistrict: string;
  facilityBlock: string;
  facilityArea: AreaTypeFilter;
  facilitySearch: string;
}

const SERVICE_SYNONYMS: Record<string, string[]> = {
  aadhar: ["aadhaar", "uidai"],
  license: ["licence", "driving", "sarathi"],
  dl: ["driving", "licence", "sarathi"],
  rc: ["vehicle", "vahan", "registration"],
  birth: ["certificate", "edistrict", "birth/death"],
  caste: ["sc/st/obc", "certificate", "edistrict"],
  opd: ["hospital", "ors", "appointment"],
  job: ["employment", "ncs", "exchange"],
  grievance: ["cpgrams", "complaint", "rti"],
  complaint: ["grievance", "cpgrams", "rera"],
  pension: ["jeevan", "pramaan", "senior", "elderline"],
  bank: ["pmjdy", "jan dhan", "dbt", "ippb"],
};

function matchesServiceSearch(service: PublicServiceItem, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const haystack = [
    service.name,
    service.responsibleDepartment,
    service.description,
    service.whoCanUse,
    service.eligibility || "",
    service.officeLocation,
    service.contactInfo,
    SERVICE_CATEGORY_MAP[service.category]?.title || "",
    ...service.documentsRequired,
  ]
    .join(" ")
    .toLowerCase();

  if (haystack.includes(q)) return true;

  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((token) => {
    if (haystack.includes(token)) return true;
    const alts = SERVICE_SYNONYMS[token];
    if (alts && alts.some((alt) => haystack.includes(alt))) return true;
    return false;
  });
}

export function ServiceDirectoryClient({
  initialCenters,
}: {
  initialCenters: ServiceCenter[];
}) {
  const { isClientHydrated, currentNavId, getEntryPageState, setEntryPageState } =
    useApp();
  const initialSaved = isClientHydrated
    ? getEntryPageState<ServiceDirectorySnapshot>("services_v2")
    : null;

  const [q, setQ] = useState(() => initialSaved?.q || "");
  const [category, setCategory] = useState<"All" | ServiceCategorySlug>(
    () => initialSaved?.category || "All"
  );
  const [govLevel, setGovLevel] = useState<"All" | "Central" | "State" | "Local">(
    () => initialSaved?.govLevel || "All"
  );
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  // Facility Finder controls
  const [facilityState, setFacilityState] = useState(
    () => initialSaved?.facilityState || "West Bengal"
  );
  const [facilityDistrict, setFacilityDistrict] = useState(
    () => initialSaved?.facilityDistrict || "All"
  );
  const [facilityBlock, setFacilityBlock] = useState(
    () => initialSaved?.facilityBlock || "All"
  );
  const [facilityArea, setFacilityArea] = useState<AreaTypeFilter>(
    () => initialSaved?.facilityArea || "all"
  );
  const [facilitySearch, setFacilitySearch] = useState(
    () => initialSaved?.facilitySearch || ""
  );
  const [facilityTypeHighlight, setFacilityTypeHighlight] = useState<
    PublicFacilityType[] | null
  >(null);

  useLayoutEffect(() => {
    const saved = getEntryPageState<ServiceDirectorySnapshot>("services_v2");
    if (!saved) return;
    queueMicrotask(() => {
      setQ(saved.q || "");
      setCategory(saved.category || "All");
      setGovLevel(saved.govLevel || "All");
      setFacilityState(saved.facilityState || "West Bengal");
      setFacilityDistrict(saved.facilityDistrict || "All");
      setFacilityBlock(saved.facilityBlock || "All");
      setFacilityArea(saved.facilityArea || "all");
      setFacilitySearch(saved.facilitySearch || "");
    });
  }, [currentNavId, getEntryPageState]);

  useEffect(() => {
    if (!isClientHydrated) return;
    setEntryPageState<ServiceDirectorySnapshot>("services_v2", {
      q,
      category,
      govLevel,
      facilityState,
      facilityDistrict,
      facilityBlock,
      facilityArea,
      facilitySearch,
    });
  }, [
    isClientHydrated,
    q,
    category,
    govLevel,
    facilityState,
    facilityDistrict,
    facilityBlock,
    facilityArea,
    facilitySearch,
    setEntryPageState,
  ]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of PUBLIC_SERVICES) {
      map[s.category] = (map[s.category] || 0) + 1;
    }
    return map;
  }, []);

  const filteredServices = useMemo(() => {
    return PUBLIC_SERVICES.filter((svc) => {
      if (category !== "All" && svc.category !== category) return false;
      if (govLevel !== "All" && svc.governmentLevel !== govLevel) return false;
      if (!matchesServiceSearch(svc, q)) return false;
      return true;
    });
  }, [category, govLevel, q]);

  const allFacilities = useMemo(
    () => mergePublicFacilities(initialCenters),
    [initialCenters]
  );

  const searchedFacilities = useMemo(() => {
    const fq = facilitySearch.trim().toLowerCase();
    return allFacilities.filter((f) => {
      if (facilityTypeHighlight && facilityTypeHighlight.length > 0 && !f.isNationalLocator) {
        if (!facilityTypeHighlight.includes(f.facilityType)) return false;
      }
      if (!fq) return true;
      const hay = `${f.name} ${f.facilityTypeLabel} ${f.address} ${f.district} ${f.state} ${f.sourceName}`.toLowerCase();
      return hay.includes(fq);
    });
  }, [allFacilities, facilitySearch, facilityTypeHighlight]);

  const districts = useMemo(
    () => getDistrictsForState(facilityState),
    [facilityState]
  );

  const localBodies = useMemo(
    () => getSupportedLocalBodies(facilityState, facilityDistrict),
    [facilityState, facilityDistrict]
  );

  function toggleExpanded(id: string) {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleJumpToFacility(types: PublicFacilityType[]) {
    setFacilityTypeHighlight(types);
    if (typeof document !== "undefined") {
      const el = document.getElementById("nearest-facility-finder");
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleResetServiceFilters() {
    setQ("");
    setCategory("All");
    setGovLevel("All");
  }

  return (
    <div className="space-y-10">
      {/* Clear Distinction Banner: Schemes vs Public Services vs Physical Facilities vs General Info */}
      <section
        aria-labelledby="civic-distinction-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div>
          <h2
            id="civic-distinction-heading"
            className="font-display text-base font-bold text-[#0F2744]"
          >
            Understanding GovtConnect Resources: Schemes, Services, Facilities &amp; Information
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            This directory covers statutory public services and citizen facilities—not only welfare benefits.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100 text-xs">
          <div className="space-y-1">
            <h3 className="font-semibold text-[#0F2744]">
              01. Government Schemes
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Targeted financial assistance, scholarships, pensions, or subsidies with specific age, income, or social eligibility rules.
            </p>
            <Link
              href="/schemes"
              className="inline-block font-semibold text-[#1D4ED8] hover:underline pt-0.5"
            >
              Browse Welfare Schemes →
            </Link>
          </div>

          <div className="space-y-1">
            <h3 className="font-semibold text-[#0F2744]">
              02. Public Services (This Directory)
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Everyday registrations, certificates, licences, OPD booking, RTI, and grievance portals open to residents regardless of welfare status.
            </p>
            <a
              href="#service-directory-listings"
              className="inline-block font-semibold text-[#1D4ED8] hover:underline pt-0.5"
            >
              Search 13 Service Categories →
            </a>
          </div>

          <div className="space-y-1">
            <h3 className="font-semibold text-[#0F2744]">
              03. Physical Facilities
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Verified brick-and-mortar Government Hospitals, Schools, BSKs, CSCs, Employment Exchanges, and Municipal Offices.
            </p>
            <a
              href="#nearest-facility-finder"
              className="inline-block font-semibold text-[#1D4ED8] hover:underline pt-0.5"
            >
              Find Nearest Verified Facility →
            </a>
          </div>

          <div className="space-y-1">
            <h3 className="font-semibold text-[#0F2744]">
              04. General Information
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Independent reference notes, fee schedules, helplines, and official portal links. GovtConnect never collects application fees.
            </p>
            <Link
              href="/sources"
              className="inline-block font-semibold text-[#1D4ED8] hover:underline pt-0.5"
            >
              Verification &amp; Official Sources →
            </Link>
          </div>
        </div>
      </section>

      {/* Search & Category Controls */}
      <section
        id="service-directory-listings"
        aria-labelledby="services-search-heading"
        className="space-y-5"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="services-search-heading"
              className="font-display text-lg font-bold text-[#0F2744]"
            >
              Search Public Services ({filteredServices.length} of {PUBLIC_SERVICES.length})
            </h2>
            {(q || category !== "All" || govLevel !== "All") && (
              <button
                type="button"
                onClick={handleResetServiceFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset service filters</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Search public services"
                placeholder="Search Aadhaar, Birth Certificate, Driving Licence, OPD, RTI, Banking, BSK..."
                className="w-full min-h-[42px] rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <select
                aria-label="Filter by service category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as "All" | ServiceCategorySlug)
                }
                className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="All">
                  All 13 Service Categories ({PUBLIC_SERVICES.length})
                </option>
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.title} ({categoryCounts[cat.slug] || 0})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter by government level"
                value={govLevel}
                onChange={(e) =>
                  setGovLevel(e.target.value as "All" | "Central" | "State" | "Local")
                }
                className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="All">All Levels</option>
                <option value="Central">Central</option>
                <option value="State">State</option>
                <option value="Local">Local / Municipal</option>
              </select>
            </div>
          </div>

          {/* 13 Interactive Category Buttons */}
          <div
            className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100"
            role="group"
            aria-label="Service categories"
          >
            <button
              type="button"
              onClick={() => setCategory("All")}
              aria-pressed={category === "All"}
              className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                category === "All"
                  ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              All Categories
            </button>
            {SERVICE_CATEGORIES.map((cat) => {
              const active = category === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setCategory(cat.slug)}
                  aria-pressed={active}
                  className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {cat.shortTitle}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Category Context Note */}
        {category !== "All" && SERVICE_CATEGORY_MAP[category] && (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="text-[#0F2744]">
                {SERVICE_CATEGORY_MAP[category].title}:
              </strong>{" "}
              {SERVICE_CATEGORY_MAP[category].description}
            </div>
            <span className="tabular-nums text-slate-500">
              {filteredServices.length} service{filteredServices.length === 1 ? "" : "s"}
            </span>
          </div>
        )}

        {/* Service Listings */}
        {filteredServices.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#0F2744]">
              No public services matched &ldquo;{q}&rdquo;.
            </p>
            <p className="text-xs text-slate-600">
              Try searching a broader term like certificate, licence, hospital, pension, employment, or clear your active filters.
            </p>
            <button
              type="button"
              onClick={handleResetServiceFilters}
              className="inline-flex min-h-[38px] items-center rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
            >
              Show All Public Services
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredServices.map((svc) => {
              const catMeta = SERVICE_CATEGORY_MAP[svc.category];
              const isExpanded = expandedIds.includes(svc.id);

              return (
                <article
                  key={svc.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                      <span className="font-semibold text-[#1D4ED8]">
                        {catMeta?.title || svc.category}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-medium text-[#0F2744]">
                        {svc.governmentLevel} Service
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        Reviewed {svc.lastVerifiedDate}
                      </span>
                    </div>

                    {/* Service Name & Responsible Department */}
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#0F2744] leading-snug">
                        {svc.name}
                      </h3>
                      <p className="mt-1 flex items-start gap-1.5 text-xs font-medium text-slate-600">
                        <Landmark
                          className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{svc.responsibleDepartment}</span>
                      </p>
                    </div>

                    {/* Description */}
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {svc.description}
                    </p>

                    {/* Core Facts (Who Can Use, Fees, Processing Time) */}
                    <dl className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
                      <div>
                        <dt className="font-medium text-slate-500">
                          Who Can Use It
                        </dt>
                        <dd className="mt-0.5 text-[#0F2744] font-medium">
                          {svc.whoCanUse}
                        </dd>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <dt className="font-medium text-slate-500 flex items-center gap-1">
                            <Wallet className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            <span>Service Fees (Verified)</span>
                          </dt>
                          <dd className="mt-0.5 text-slate-700 leading-relaxed">
                            {svc.serviceFees}
                          </dd>
                        </div>

                        <div>
                          <dt className="font-medium text-slate-500 flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            <span>Processing Time</span>
                          </dt>
                          <dd className="mt-0.5 text-slate-700 leading-relaxed">
                            {svc.processingTime}
                          </dd>
                        </div>
                      </div>
                    </dl>

                    {/* Expandable Full Service Record (All Remaining 12 Fields) */}
                    {isExpanded && (
                      <div className="pt-3 border-t border-slate-200 space-y-3 text-xs">
                        <div>
                          <p className="font-semibold text-[#0F2744]">
                            Eligibility (If Applicable)
                          </p>
                          <p className="mt-0.5 text-slate-600 leading-relaxed">
                            {svc.eligibility ||
                              "No income or special welfare eligibility restriction; standard resident/citizen statutory verification applies."}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-[#0F2744] flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                            <span>Documents Required</span>
                          </p>
                          <ul className="mt-1 list-disc pl-5 space-y-1 text-slate-600">
                            {svc.documentsRequired.map((doc) => (
                              <li key={doc}>{doc}</li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <p className="font-semibold text-[#0F2744]">
                            Application Procedure
                          </p>
                          <ol className="mt-1 list-decimal pl-5 space-y-1 text-slate-600">
                            {svc.applicationProcedure.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <p className="font-semibold text-[#0F2744] flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                              <span>Office Location (If Applicable)</span>
                            </p>
                            <p className="mt-0.5 text-slate-600 leading-relaxed">
                              {svc.officeLocation}
                            </p>
                          </div>
                          <div>
                            <p className="font-semibold text-[#0F2744] flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                              <span>Contact Information</span>
                            </p>
                            <p className="mt-0.5 text-slate-600 leading-relaxed">
                              {svc.contactInfo}
                            </p>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-500">
                          Scope: {svc.stateApplicability} · Source: {svc.sourceAttribution}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Card Action Footer */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleExpanded(svc.id)}
                        aria-expanded={isExpanded}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F2744] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Hide Procedure &amp; Docs</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Procedure, Docs &amp; Contact</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleJumpToFacility(svc.relatedFacilityTypes)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                        <span>Nearest Facility</span>
                      </button>
                    </div>

                    {svc.officialPortalUrl ? (
                      <a
                        href={svc.officialPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-500">
                        In-person office application
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Nearest Verified Government Facility Finder */}
      <section
        id="nearest-facility-finder"
        aria-labelledby="nearest-facility-heading"
        className="space-y-4 pt-4 border-t border-slate-200"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="nearest-facility-heading"
                className="font-display text-xl font-bold text-[#0F2744]"
              >
                Find Nearest Verified Government Facility
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Select your State, District, and Block or Municipality (where mapped) to locate verified Bangla Sahayata Kendras, Hospitals, Schools, Employment Exchanges, and Offices.
              </p>
            </div>

            {facilityTypeHighlight && (
              <button
                type="button"
                onClick={() => setFacilityTypeHighlight(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Show All Facility Types
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2 relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={facilitySearch}
                onChange={(e) => setFacilitySearch(e.target.value)}
                aria-label="Search nearest verified facility"
                placeholder="Search hospital, BSK, CSC, employment exchange..."
                className="w-full min-h-[40px] rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <select
              aria-label="Facility state"
              value={facilityState}
              onChange={(e) => {
                setFacilityState(e.target.value);
                setFacilityDistrict("All");
                setFacilityBlock("All");
              }}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              {INDIAN_STATES_AND_UTS.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Facility district"
              value={facilityDistrict}
              onChange={(e) => {
                setFacilityDistrict(e.target.value);
                setFacilityBlock("All");
              }}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="All">All Districts ({districts.length})</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              aria-label="Facility block or municipality"
              value={facilityBlock}
              disabled={localBodies.length === 0}
              onChange={(e) => setFacilityBlock(e.target.value)}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
            >
              {facilityDistrict === "All" ? (
                <option value="All">All Blocks / ULBs</option>
              ) : localBodies.length === 0 ? (
                <option value="All">Not mapped yet</option>
              ) : (
                <>
                  <option value="All">All Mapped Blocks / ULBs</option>
                  {localBodies.map((lb) => (
                    <option key={lb.name} value={lb.name}>
                      {lb.name}
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>
        </div>

        <FacilityMapExplorer
          facilities={searchedFacilities}
          selectedState={facilityState}
          selectedDistrict={facilityDistrict}
          selectedBlock={facilityBlock}
          areaType={facilityArea}
          title="Verified Public Facilities & Service Centres"
        />
      </section>
    </div>
  );
}
