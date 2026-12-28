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
  LayoutGrid,
  List,
  Phone,
  RotateCcw,
  Search,
  Wallet,
} from "lucide-react";
import { useTouchHighlight } from "@/lib/use-touch-highlight";
import {
  PUBLIC_SERVICES,
  SERVICE_CATEGORIES,
  SERVICE_CATEGORY_MAP,
  type PublicServiceItem,
  type ServiceCategorySlug,
} from "@/lib/constants/public-services";
import { useApp } from "@/components/AppProvider";
import {
  localizeOption,
  localizePublicService,
  localizeServiceCategory,
  localizeStateName,
} from "@/lib/locales/helpers";

interface ServiceDirectorySnapshot {
  q: string;
  category: "All" | ServiceCategorySlug;
  govLevel: "All" | "Central" | "State" | "Local";
  view?: "grid" | "list";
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

export function ServiceDirectoryClient() {
  const {
    isClientHydrated,
    currentNavId,
    getEntryPageState,
    setEntryPageState,
    language,
    ui,
  } = useApp();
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
  const [viewMode, setViewMode] = useState<"grid" | "list">(() =>
    initialSaved?.view === "list" ? "list" : "grid"
  );
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  useLayoutEffect(() => {
    const saved = getEntryPageState<ServiceDirectorySnapshot>("services_v2");
    if (!saved) return;
    queueMicrotask(() => {
      setQ(saved.q || "");
      setCategory(saved.category || "All");
      setGovLevel(saved.govLevel || "All");
      setViewMode(saved.view === "list" ? "list" : "grid");
    });
  }, [currentNavId, getEntryPageState]);

  useEffect(() => {
    if (!isClientHydrated) return;
    setEntryPageState<ServiceDirectorySnapshot>("services_v2", {
      q,
      category,
      govLevel,
      view: viewMode,
    });
  }, [isClientHydrated, q, category, govLevel, viewMode, setEntryPageState]);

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

  function toggleExpanded(id: string) {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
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

            <div className="flex flex-wrap items-center gap-2.5">
              {(q || category !== "All" || govLevel !== "All") && (
                <button
                  type="button"
                  onClick={handleResetServiceFilters}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isHi ? "फ़िल्टर रीसेट करें" : "Reset service filters"}</span>
                </button>
              )}

              <div
                role="group"
                aria-label={ui.schemes.viewModeAria}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  aria-label={ui.schemes.gridView}
                  className={`min-h-[32px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === "grid"
                      ? "bg-white text-[#1D4ED8] shadow-xs"
                      : "text-slate-600 hover:text-[#0F2744]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.schemes.gridView}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                  aria-label={ui.schemes.listView}
                  className={`min-h-[32px] inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === "list"
                      ? "bg-white text-[#1D4ED8] shadow-xs"
                      : "text-slate-600 hover:text-[#0F2744]"
                  }`}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.schemes.listView}</span>
                </button>
              </div>
            </div>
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
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredServices.map((svc) => {
              const catMeta = localizedCategories.find((c) => c.slug === svc.category);
              const isExpanded = expandedIds.includes(svc.id);
              const touchKey = `svc:${svc.id}`;
              const cardTouched = isTouched(touchKey);

              return (
                <article
                  key={svc.id}
                  {...getTouchProps(touchKey)}
                  className={`group rounded-xl border bg-white p-5 flex flex-col justify-between space-y-4 touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out motion-reduce:transition-none motion-reduce:transform-none hover:-translate-y-1 hover:scale-[1.015] hover:border-[#1D4ED8] hover:ring-2 hover:ring-[#1D4ED8]/25 hover:shadow-lg hover:shadow-blue-900/10 active:-translate-y-1 active:scale-[1.015] active:border-[#1D4ED8] active:ring-2 active:ring-[#1D4ED8]/30 active:shadow-lg active:shadow-blue-900/10 focus-visible:outline-none focus-visible:-translate-y-1 focus-visible:scale-[1.015] focus-visible:border-[#1D4ED8] focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/35 focus-visible:shadow-lg focus-visible:shadow-blue-900/10 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/25 ${
                    cardTouched
                      ? "relative z-10 -translate-y-1.5 scale-[1.015] border-[#1D4ED8] ring-2 ring-[#1D4ED8]/35 shadow-lg shadow-blue-900/15"
                      : "border-slate-200"
                  }`}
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
                      <h3
                        className={`font-display text-lg font-bold leading-snug transition-colors duration-100 group-hover:text-[#1D4ED8] group-active:text-[#1D4ED8] group-focus-visible:text-[#1D4ED8] ${
                          cardTouched ? "text-[#1D4ED8]" : "text-[#0F2744]"
                        }`}
                      >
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
        ) : (
          <div
            role="list"
            className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100"
          >
            {filteredServices.map((svc, idx) => {
              const catMeta = localizedCategories.find((c) => c.slug === svc.category);
              const isExpanded = expandedIds.includes(svc.id);
              const touchKey = `svc-list:${svc.id}`;
              const cardTouched = isTouched(touchKey);

              return (
                <div
                  key={svc.id}
                  role="listitem"
                  {...getTouchProps(touchKey)}
                  className={`group relative first:rounded-t-xl last:rounded-b-xl px-4 py-3.5 touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out motion-reduce:transition-none motion-reduce:transform-none hover:z-10 hover:rounded-lg hover:bg-[#F5F9FF] hover:ring-2 hover:ring-[#1D4ED8]/30 hover:shadow-md hover:shadow-blue-900/10 ${
                    cardTouched
                      ? "z-10 rounded-lg bg-[#F5F9FF] ring-2 ring-[#1D4ED8]/35 shadow-md shadow-blue-900/10"
                      : ""
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span className="mt-0.5 w-6 shrink-0 text-right font-mono text-xs font-semibold text-slate-400 tabular-nums select-none">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                          <span className="font-semibold text-[#1D4ED8]">
                            {catMeta?.title || svc.category}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="font-medium text-[#0F2744]">
                            {localizeOption("governmentLevel", svc.governmentLevel, language)}{" "}
                            {isHi ? "सेवा" : "Service"}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="font-mono tabular-nums">
                            {isHi ? "समीक्षा:" : "Reviewed"} {svc.lastVerifiedDate}
                          </span>
                        </div>
                        <h3
                          className={`font-display text-sm sm:text-base font-bold leading-snug transition-colors ${
                            cardTouched ? "text-[#1D4ED8]" : "text-[#0F2744] group-hover:text-[#1D4ED8]"
                          }`}
                        >
                          {svc.name}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-1">
                          {svc.responsibleDepartment} — {svc.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 pl-9 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => toggleExpanded(svc.id)}
                        aria-expanded={isExpanded}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0F2744] hover:border-blue-300 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isHi ? "छिपाएं" : "Hide"}</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isHi ? "विवरण" : "Details"}</span>
                          </>
                        )}
                      </button>

                      {svc.officialPortalUrl ? (
                        <a
                          href={svc.officialPortalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-3 py-1 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap"
                        >
                          <span>{isHi ? "आधिकारिक पोर्टल" : "Official Portal"}</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {isHi ? "व्यक्तिगत कार्यालय आवेदन" : "In-person office"}
                        </span>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 pt-3 pl-9 border-t border-slate-200 space-y-3 text-xs">
                      <p className="text-slate-600 leading-relaxed">{svc.description}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <p className="font-semibold text-[#0F2744]">
                            {isHi ? "कौन उपयोग कर सकता है" : "Who Can Use It"}
                          </p>
                          <p className="mt-0.5 text-slate-600">{svc.whoCanUse}</p>
                        </div>
                        <div>
                          <p className="font-semibold text-[#0F2744]">
                            {isHi ? "सेवा शुल्क (सत्यापित)" : "Service Fees (Verified)"}
                          </p>
                          <p className="mt-0.5 text-slate-600">{svc.serviceFees}</p>
                        </div>
                        <div>
                          <p className="font-semibold text-[#0F2744]">
                            {isHi ? "प्रसंस्करण समय" : "Processing Time"}
                          </p>
                          <p className="mt-0.5 text-slate-600">{svc.processingTime}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <p className="font-semibold text-[#0F2744]">
                            {isHi ? "आवश्यक दस्तावेज" : "Documents Required"}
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
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div>
                          <p className="font-semibold text-[#0F2744]">
                            {isHi ? "कार्यालय स्थल" : "Office Location (If Applicable)"}
                          </p>
                          <p className="mt-0.5 text-slate-600">{svc.officeLocation}</p>
                        </div>
                        <div>
                          <p className="font-semibold text-[#0F2744]">
                            {isHi ? "संपर्क जानकारी" : "Contact Information"}
                          </p>
                          <p className="mt-0.5 text-slate-600">{svc.contactInfo}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
