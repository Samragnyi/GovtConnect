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
import { useTouchHighlight } from "@/lib/use-touch-highlight";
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
import {
  localizeDistrictName,
  localizeOption,
  localizePublicService,
  localizeServiceCategory,
  localizeServiceCenter,
  localizeStateName,
} from "@/lib/locales/helpers";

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
  aadhar: ["aadhaar", "uidai", "आधार"],
  aadhaar: ["aadhar", "uidai", "आधार"],
  आधार: ["aadhar", "aadhaar", "uidai"],
  license: ["licence", "driving", "sarathi", "लाइसेंस"],
  dl: ["driving", "licence", "sarathi"],
  rc: ["vehicle", "vahan", "registration"],
  birth: ["certificate", "edistrict", "जन्म", "प्रमाण"],
  caste: ["sc/st/obc", "certificate", "जाति"],
  opd: ["hospital", "ors", "appointment", "अस्पताल"],
  job: ["employment", "ncs", "exchange", "नौकरी", "रोजगार"],
  grievance: ["cpgrams", "complaint", "rti", "शिकायत"],
  complaint: ["grievance", "cpgrams", "rera", "शिकायत"],
  pension: ["jeevan", "pramaan", "senior", "elderline", "पेंशन"],
  bank: ["pmjdy", "jan dhan", "dbt", "ippb", "बैंक"],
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
  const { isClientHydrated, currentNavId, getEntryPageState, setEntryPageState, language } =
    useApp();
  const isHi = language === "hi";
  const { isTouched, getTouchProps } = useTouchHighlight();

  const localizedCategories = useMemo(
    () => SERVICE_CATEGORIES.map((c) => localizeServiceCategory(c, language)),
    [language]
  );

  const localizedServices = useMemo(
    () => PUBLIC_SERVICES.map((s) => localizePublicService(s, language)),
    [language]
  );

  const localizedCenters = useMemo(
    () => initialCenters.map((c) => localizeServiceCenter(c, language)),
    [initialCenters, language]
  );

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

  // Facility finder states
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

  const allFacilities = useMemo(
    () => mergePublicFacilities(localizedCenters),
    [localizedCenters]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of localizedServices) {
      counts[s.category] = (counts[s.category] || 0) + 1;
    }
    return counts;
  }, [localizedServices]);

  const filteredServices = useMemo(() => {
    return localizedServices.filter((service) => {
      if (category !== "All" && service.category !== category) return false;
      if (govLevel !== "All" && service.governmentLevel !== govLevel) return false;
      return matchesServiceSearch(service, q);
    });
  }, [localizedServices, category, govLevel, q]);

  const searchedFacilities = useMemo(() => {
    const fq = facilitySearch.trim().toLowerCase();
    return allFacilities.filter((f) => {
      if (
        facilityTypeHighlight &&
        facilityTypeHighlight.length > 0 &&
        !facilityTypeHighlight.includes(f.facilityType)
      ) {
        return false;
      }
      if (!fq) return true;
      const hay = `${f.name} ${f.facilityType} ${f.facilityTypeLabel} ${f.address} ${f.district} ${f.blockOrMunicipality || ""} ${f.state} ${f.sourceName} ${f.contactInfo} ${(f.services || []).join(" ")}`.toLowerCase();
      if (hay.includes(fq)) return true;
      // Preserve relevant nationwide official locators when searching generic facility keywords
      if (f.isNationalLocator) {
        const keywordMap: Record<PublicFacilityType, string[]> = {
          school: ["school", "vidyalaya", "college", "education", "shiksha", "study"],
          hospital: ["hospital", "health", "clinic", "medical", "phc", "chc", "doctor"],
          service_centre: ["bsk", "csc", "seva", "centre", "center", "kendra", "service"],
          govt_office: ["office", "bdo", "sdo", "dm", "collectorate", "block", "municipal", "govt", "government"],
          employment_centre: ["job", "employment", "career", "exchange", "work", "skill"],
          other: ["facility", "centre", "center", "office"],
        };
        const typeKeys = keywordMap[f.facilityType] || [];
        return typeKeys.some((k) => fq.includes(k) || k.includes(fq));
      }
      return false;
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
      {/* Clear Distinction Banner */}
      <section
        aria-labelledby="civic-distinction-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
      >
        <div>
          <h2
            id="civic-distinction-heading"
            className="font-display text-base font-bold text-[#0F2744]"
          >
            {isHi
              ? "GovtConnect संसाधनों को समझें: योजनाएं, नागरिक सेवाएं, भौतिक केंद्र एवं सामान्य जानकारी"
              : "Understanding GovtConnect Resources: Schemes, Services, Facilities & Information"}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            {isHi
              ? "यह निर्देशिका केवल कल्याणकारी लाभों तक सीमित नहीं है, बल्कि वैधानिक नागरिक सेवाओं और केंद्रों को भी कवर करती है।"
              : "This directory covers statutory public services and citizen facilities—not only welfare benefits."}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100 text-xs">
          <div className="space-y-1">
            <h3 className="font-semibold text-[#0F2744]">
              {isHi ? "01. सरकारी योजनाएं" : "01. Government Schemes"}
            </h3>
            <p className="text-slate-600 leading-relaxed">
              {isHi
                ? "लक्षित वित्तीय सहायता, छात्रवृत्ति, पेंशन या सब्सिडी जिसमें विशिष्ट आयु, आय या सामाजिक पात्रता नियम होते हैं।"
                : "Targeted financial assistance, scholarships, pensions, or subsidies with specific age, income, or social eligibility rules."}
            </p>
            <Link
              href="/schemes"
              className="inline-block font-semibold text-[#1D4ED8] hover:underline pt-0.5"
            >
              {isHi ? "कल्याणकारी योजनाएं देखें →" : "Browse Welfare Schemes →"}
            </Link>
          </div>

          <div className="space-y-1">
            <h3 className="font-semibold text-[#0F2744]">
              {isHi ? "02. नागरिक सेवाएं (यह निर्देशिका)" : "02. Public Services (This Directory)"}
            </h3>
            <p className="text-slate-600 leading-relaxed">
              {isHi
                ? "दैनिक पंजीकरण, प्रमाण पत्र, लाइसेंस, अस्पताल ओपीडी बुकिंग, आरटीआई और शिकायत पोर्टल जो सभी नागरिकों के लिए खुले हैं।"
                : "Everyday registrations, certificates, licences, OPD booking, RTI, and grievance portals open to residents regardless of welfare status."}
            </p>
            <a
              href="#service-directory-listings"
              className="inline-block font-semibold text-[#1D4ED8] hover:underline pt-0.5"
            >
              {isHi ? "13 सेवा श्रेणियां खोजें →" : "Search 13 Service Categories →"}
            </a>
          </div>

          <div className="space-y-1">
            <h3 className="font-semibold text-[#0F2744]">
              {isHi ? "03. भौतिक केंद्र व कार्यालय" : "03. Physical Facilities"}
            </h3>
            <p className="text-slate-600 leading-relaxed">
              {isHi
                ? "सत्यापित सरकारी अस्पताल, विद्यालय, बांग्ला सहायता केंद्र (BSK), सीएससी, रोजगार कार्यालय और नगरपालिका डेस्क।"
                : "Verified brick-and-mortar Government Hospitals, Schools, BSKs, CSCs, Employment Exchanges, and Municipal Offices."}
            </p>
            <a
              href="#nearest-facility-finder"
              className="inline-block font-semibold text-[#1D4ED8] hover:underline pt-0.5"
            >
              {isHi ? "नजदीकी सत्यापित केंद्र खोजें →" : "Find Nearest Verified Facility →"}
            </a>
          </div>

          <div className="space-y-1">
            <h3 className="font-semibold text-[#0F2744]">
              {isHi ? "04. सामान्य जानकारी व स्रोत" : "04. General Information"}
            </h3>
            <p className="text-slate-600 leading-relaxed">
              {isHi
                ? "स्वतंत्र संदर्भ, शुल्क तालिकाएं, हेल्पलाइन और आधिकारिक पोर्टल लिंक। GovtConnect कभी आवेदन शुल्क नहीं लेता।"
                : "Independent reference notes, fee schedules, helplines, and official portal links. GovtConnect never collects application fees."}
            </p>
            <Link
              href="/sources"
              className="inline-block font-semibold text-[#1D4ED8] hover:underline pt-0.5"
            >
              {isHi ? "सत्यापन एवं आधिकारिक स्रोत →" : "Verification & Official Sources →"}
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
              {isHi
                ? `नागरिक सेवाएं खोजें (${filteredServices.length} / ${PUBLIC_SERVICES.length})`
                : `Search Public Services (${filteredServices.length} of ${PUBLIC_SERVICES.length})`}
            </h2>
            {(q || category !== "All" || govLevel !== "All") && (
              <button
                type="button"
                onClick={handleResetServiceFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isHi ? "फ़िल्टर रीसेट करें" : "Reset service filters"}</span>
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
                aria-label={isHi ? "नागरिक सेवाएं खोजें" : "Search public services"}
                placeholder={
                  isHi
                    ? "आधार, जन्म प्रमाण पत्र, ड्राइविंग लाइसेंस, ओपीडी, आरटीआई, बैंकिंग, बीएसके खोजें..."
                    : "Search Aadhaar, Birth Certificate, Driving Licence, OPD, RTI, Banking, BSK..."
                }
                className="w-full min-h-[42px] rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <select
                aria-label={isHi ? "सेवा श्रेणी अनुसार फ़िल्टर" : "Filter by service category"}
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as "All" | ServiceCategorySlug)
                }
                className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="All">
                  {isHi
                    ? `सभी 13 सेवा श्रेणियां (${PUBLIC_SERVICES.length})`
                    : `All 13 Service Categories (${PUBLIC_SERVICES.length})`}
                </option>
                {localizedCategories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.title} ({categoryCounts[cat.slug] || 0})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label={isHi ? "शासन स्तर फ़िल्टर" : "Filter by government level"}
                value={govLevel}
                onChange={(e) =>
                  setGovLevel(e.target.value as "All" | "Central" | "State" | "Local")
                }
                className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="All">{isHi ? "सभी स्तर" : "All Levels"}</option>
                <option value="Central">{isHi ? "केंद्रीय" : "Central"}</option>
                <option value="State">{isHi ? "राज्य" : "State"}</option>
                <option value="Local">{isHi ? "स्थानीय / नगर पालिका" : "Local / Municipal"}</option>
              </select>
            </div>
          </div>

          {/* 13 Interactive Category Buttons */}
          <div
            className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100"
            role="group"
            aria-label={isHi ? "सेवा श्रेणियां" : "Service categories"}
          >
            <button
              type="button"
              onClick={() => setCategory("All")}
              aria-pressed={category === "All"}
              {...getTouchProps("svc-cat:All")}
              className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out will-change-transform motion-reduce:transition-none motion-reduce:transform-none hover:-translate-y-0.5 hover:scale-[1.02] hover:border-[#1D4ED8] hover:ring-2 hover:ring-[#1D4ED8]/25 hover:shadow-sm active:-translate-y-0.5 active:scale-[1.02] active:border-[#1D4ED8] active:ring-2 active:ring-[#1D4ED8]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/35 ${
                isTouched("svc-cat:All")
                  ? "relative z-10 -translate-y-0.5 scale-[1.02] ring-2 ring-[#1D4ED8]/35 shadow-sm"
                  : ""
              } ${
                category === "All"
                  ? "border-[#0F2744] bg-[#0F2744] text-white"
                  : isTouched("svc-cat:All")
                  ? "border-[#1D4ED8] bg-[#F5F9FF] text-[#1D4ED8]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-[#F5F9FF]"
              }`}
            >
              {isHi ? "सभी श्रेणियां" : "All Categories"}
            </button>
            {localizedCategories.map((cat) => {
              const active = category === cat.slug;
              const svcTouchKey = `svc-cat:${cat.slug}`;
              const svcTouched = isTouched(svcTouchKey);
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setCategory(cat.slug)}
                  aria-pressed={active}
                  {...getTouchProps(svcTouchKey)}
                  className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out will-change-transform motion-reduce:transition-none motion-reduce:transform-none hover:-translate-y-0.5 hover:scale-[1.02] hover:border-[#1D4ED8] hover:ring-2 hover:ring-[#1D4ED8]/25 hover:shadow-sm active:-translate-y-0.5 active:scale-[1.02] active:border-[#1D4ED8] active:ring-2 active:ring-[#1D4ED8]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/35 ${
                    svcTouched
                      ? "relative z-10 -translate-y-0.5 scale-[1.02] ring-2 ring-[#1D4ED8]/35 shadow-sm"
                      : ""
                  } ${
                    active
                      ? "border-[#0F2744] bg-[#0F2744] text-white"
                      : svcTouched
                      ? "border-[#1D4ED8] bg-[#F5F9FF] text-[#1D4ED8]"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-[#F5F9FF]"
                  }`}
                >
                  {cat.shortTitle}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Category Context Note */}
        {category !== "All" && (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="text-[#0F2744]">
                {localizedCategories.find((c) => c.slug === category)?.title || category}:
              </strong>{" "}
              {localizedCategories.find((c) => c.slug === category)?.description}
            </div>
            <span className="tabular-nums text-slate-500">
              {filteredServices.length} {isHi ? "सेवाएं" : filteredServices.length === 1 ? "service" : "services"}
            </span>
          </div>
        )}

        {/* Service Listings */}
        {filteredServices.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#0F2744]">
              {isHi ? `"${q}" से कोई सेवा मेल नहीं खाती।` : `No public services matched "${q}".`}
            </p>
            <p className="text-xs text-slate-600">
              {isHi
                ? "प्रमाण पत्र, लाइसेंस, अस्पताल, पेंशन या रोजगार जैसे व्यापक शब्द खोजें।"
                : "Try searching a broader term like certificate, licence, hospital, pension, employment, or clear your active filters."}
            </p>
            <button
              type="button"
              onClick={handleResetServiceFilters}
              className="inline-flex min-h-[38px] items-center rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] cursor-pointer"
            >
              {isHi ? "सभी नागरिक सेवाएं दिखाएं" : "Show All Public Services"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredServices.map((svc) => {
              const catMeta = localizedCategories.find((c) => c.slug === svc.category);
              const isExpanded = expandedIds.includes(svc.id);

              return (
                <article
                  key={svc.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                      <span className="font-semibold text-[#1D4ED8]">
                        {catMeta?.title || svc.category}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-medium text-[#0F2744]">
                        {localizeOption("governmentLevel", svc.governmentLevel, language)}{" "}
                        {isHi ? "सेवा" : "Service"}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {isHi ? "समीक्षा:" : "Reviewed"} {svc.lastVerifiedDate}
                      </span>
                    </div>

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

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {svc.description}
                    </p>

                    <dl className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
                      <div>
                        <dt className="font-medium text-slate-500">
                          {isHi ? "कौन उपयोग कर सकता है" : "Who Can Use It"}
                        </dt>
                        <dd className="mt-0.5 text-[#0F2744] font-medium">
                          {svc.whoCanUse}
                        </dd>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <dt className="font-medium text-slate-500 flex items-center gap-1">
                            <Wallet className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            <span>{isHi ? "सेवा शुल्क (सत्यापित)" : "Service Fees (Verified)"}</span>
                          </dt>
                          <dd className="mt-0.5 text-slate-700 leading-relaxed">
                            {svc.serviceFees}
                          </dd>
                        </div>

                        <div>
                          <dt className="font-medium text-slate-500 flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            <span>{isHi ? "प्रसंस्करण समय" : "Processing Time"}</span>
                          </dt>
                          <dd className="mt-0.5 text-slate-700 leading-relaxed">
                            {svc.processingTime}
                          </dd>
                        </div>
                      </div>
                    </dl>

                    {isExpanded && (
                      <div className="pt-3 border-t border-slate-200 space-y-3 text-xs">
                        <div>
                          <p className="font-semibold text-[#0F2744]">
                            {isHi ? "पात्रता (यदि लागू हो)" : "Eligibility (If Applicable)"}
                          </p>
                          <p className="mt-0.5 text-slate-600 leading-relaxed">
                            {svc.eligibility ||
                              (isHi
                                ? "कोई आय या विशेष कल्याण पात्रता प्रतिबंध नहीं; मानक नागरिक वैधानिक सत्यापन लागू होता है।"
                                : "No income or special welfare eligibility restriction; standard resident/citizen statutory verification applies.")}
                          </p>
                        </div>

                        <div>
                          <p className="font-semibold text-[#0F2744] flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                            <span>{isHi ? "आवश्यक दस्तावेज" : "Documents Required"}</span>
                          </p>
                          <ul className="mt-1 list-disc pl-5 space-y-1 text-slate-600">
                            {svc.documentsRequired.map((doc) => (
                              <li key={doc}>{doc}</li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <p className="font-semibold text-[#0F2744]">
                            {isHi ? "आवेदन प्रक्रिया" : "Application Procedure"}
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
                              <span>{isHi ? "कार्यालय स्थल" : "Office Location (If Applicable)"}</span>
                            </p>
                            <p className="mt-0.5 text-slate-600 leading-relaxed">
                              {svc.officeLocation}
                            </p>
                          </div>
                          <div>
                            <p className="font-semibold text-[#0F2744] flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                              <span>{isHi ? "संपर्क जानकारी" : "Contact Information"}</span>
                            </p>
                            <p className="mt-0.5 text-slate-600 leading-relaxed">
                              {svc.contactInfo}
                            </p>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-500">
                          {isHi ? "दायरा:" : "Scope:"} {localizeStateName(svc.stateApplicability, language)} ·{" "}
                          {isHi ? "स्रोत:" : "Source:"} {svc.sourceAttribution}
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
                            <span>{isHi ? "प्रक्रिया व दस्तावेज छिपाएं" : "Hide Procedure & Docs"}</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isHi ? "प्रक्रिया, दस्तावेज व संपर्क" : "Procedure, Docs & Contact"}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleJumpToFacility(svc.relatedFacilityTypes)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                        <span>{isHi ? "नजदीकी केंद्र" : "Nearest Facility"}</span>
                      </button>
                    </div>

                    {svc.officialPortalUrl ? (
                      <a
                        href={svc.officialPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap"
                      >
                        <span>{isHi ? "आधिकारिक पोर्टल" : "Official Portal"}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-500">
                        {isHi ? "व्यक्तिगत कार्यालय आवेदन" : "In-person office application"}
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
                {isHi
                  ? "नजदीकी सत्यापित सरकारी सुविधा केंद्र खोजें"
                  : "Find Nearest Verified Government Facility"}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {isHi
                  ? "सत्यापित बांग्ला सहायता केंद्र, अस्पताल, विद्यालय, रोजगार कार्यालय और प्रशासनिक डेस्क खोजने के लिए अपना राज्य और जिला चुनें।"
                  : "Select your State, District, and Block or Municipality (where mapped) to locate verified Bangla Sahayata Kendras, Hospitals, Schools, Employment Exchanges, and Offices."}
              </p>
            </div>

            {facilityTypeHighlight && (
              <button
                type="button"
                onClick={() => setFacilityTypeHighlight(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {isHi ? "सभी सुविधा प्रकार दिखाएं" : "Show All Facility Types"}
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
                aria-label={isHi ? "नजदीकी केंद्र खोजें" : "Search nearest verified facility"}
                placeholder={
                  isHi
                    ? "अस्पताल, बीएसके, सीएससी, रोजगार कार्यालय खोजें..."
                    : "Search hospital, BSK, CSC, employment exchange..."
                }
                className="w-full min-h-[40px] rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <select
              aria-label={isHi ? "सुविधा राज्य" : "Facility state"}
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
                  {localizeStateName(s.name, language)}
                </option>
              ))}
            </select>

            <select
              aria-label={isHi ? "सुविधा जिला" : "Facility district"}
              value={facilityDistrict}
              onChange={(e) => {
                setFacilityDistrict(e.target.value);
                setFacilityBlock("All");
              }}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="All">
                {isHi ? `सभी जिले (${districts.length})` : `All Districts (${districts.length})`}
              </option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {localizeDistrictName(d, language)}
                </option>
              ))}
            </select>

            <select
              aria-label={isHi ? "सुविधा प्रखंड या निकाय" : "Facility block or municipality"}
              value={facilityBlock}
              disabled={localBodies.length === 0}
              onChange={(e) => setFacilityBlock(e.target.value)}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
            >
              {facilityDistrict === "All" ? (
                <option value="All">{isHi ? "सभी प्रखंड / निकाय" : "All Blocks / ULBs"}</option>
              ) : localBodies.length === 0 ? (
                <option value="All">{isHi ? "अभी मैप नहीं हुआ" : "Not mapped yet"}</option>
              ) : (
                <>
                  <option value="All">
                    {isHi ? "सभी मैप किए गए प्रखंड / निकाय" : "All Mapped Blocks / ULBs"}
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
        </div>

        <FacilityMapExplorer
          facilities={searchedFacilities}
          selectedState={facilityState}
          selectedDistrict={facilityDistrict}
          selectedBlock={facilityBlock}
          areaType={facilityArea}
          title={isHi ? "सत्यापित सार्वजनिक सुविधाएं एवं नागरिक सेवा केंद्र" : "Verified Public Facilities & Service Centres"}
          onResetFilters={() => {
            setFacilitySearch("");
            setFacilityBlock("All");
            setFacilityArea("all");
            setFacilityTypeHighlight(null);
          }}
        />
      </section>
    </div>
  );
}
