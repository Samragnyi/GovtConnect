"use client";

import React, { useMemo, useState } from "react";
import {
  Briefcase,
  Building2,
  Clock,
  ExternalLink,
  GraduationCap,
  Hospital,
  Landmark,
  List,
  Map as MapIcon,
  MapPin,
  Phone,
  ShieldAlert,
} from "lucide-react";
import {
  DISTRICT_BOUNDS,
  FACILITY_TYPE_LABELS,
  INDIA_GEO_BOUNDS,
  type GeoBoundingBox,
  type PublicFacility,
  type PublicFacilityType,
  getStateProfileByName,
} from "@/lib/constants/location-explorer";
import { filterFacilitiesByLocation, type AreaTypeFilter } from "@/lib/location-filtering";
import { useApp } from "@/components/AppProvider";
import {
  localizeDistrictName,
  localizeFacilityTypeLabel,
  localizeOption,
  localizePublicFacility,
  localizeStateName,
} from "@/lib/locales/helpers";

const FACILITY_FILTERS: Array<{
  value: "All" | PublicFacilityType;
  labelEn: string;
  labelHi: string;
}> = [
  { value: "All", labelEn: "All Facilities", labelHi: "सभी सुविधाएं" },
  { value: "hospital", labelEn: "Govt Hospitals", labelHi: "सरकारी अस्पताल" },
  { value: "school", labelEn: "Govt Schools", labelHi: "सरकारी विद्यालय" },
  { value: "service_centre", labelEn: "Public Service Centres", labelHi: "नागरिक सुविधा केंद्र" },
  { value: "govt_office", labelEn: "Govt Offices", labelHi: "सरकारी कार्यालय" },
  { value: "employment_centre", labelEn: "Employment Centres", labelHi: "रोजगार केंद्र" },
  { value: "other", labelEn: "Other Facilities", labelHi: "अन्य सुविधाएं" },
];

function FacilityIcon({
  type,
  className = "h-4 w-4",
}: {
  type: PublicFacilityType;
  className?: string;
}) {
  switch (type) {
    case "hospital":
      return <Hospital className={className} aria-hidden="true" />;
    case "school":
      return <GraduationCap className={className} aria-hidden="true" />;
    case "service_centre":
      return <Building2 className={className} aria-hidden="true" />;
    case "govt_office":
      return <Landmark className={className} aria-hidden="true" />;
    case "employment_centre":
      return <Briefcase className={className} aria-hidden="true" />;
    default:
      return <MapPin className={className} aria-hidden="true" />;
  }
}

function getMarkerColor(type: PublicFacilityType): string {
  switch (type) {
    case "hospital":
      return "#DC2626";
    case "school":
      return "#0284C7";
    case "service_centre":
      return "#1D4ED8";
    case "govt_office":
      return "#0F2744";
    case "employment_centre":
      return "#047857";
    default:
      return "#6D28D9";
  }
}

function projectCoord(
  lat: number,
  lng: number,
  bounds: GeoBoundingBox,
  width: number,
  height: number,
  pad: number
): { x: number; y: number } {
  const latSpan = Math.max(0.08, bounds.latMax - bounds.latMin);
  const lngSpan = Math.max(0.08, bounds.lngMax - bounds.lngMin);
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const x = pad + ((lng - bounds.lngMin) / lngSpan) * innerW;
  const y = pad + ((bounds.latMax - lat) / latSpan) * innerH;
  return {
    x: Math.min(width - pad, Math.max(pad, x)),
    y: Math.min(height - pad, Math.max(pad, y)),
  };
}

export function FacilityMapExplorer({
  facilities,
  selectedState,
  selectedDistrict,
  selectedBlock = "All",
  areaType = "all",
  title,
  onResetFilters,
}: {
  facilities: PublicFacility[];
  selectedState: string;
  selectedDistrict: string;
  selectedBlock?: string;
  areaType?: AreaTypeFilter;
  title?: string;
  onResetFilters?: () => void;
}) {
  const { language } = useApp();
  const isHi = language === "hi";

  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [facilityFilter, setFacilityFilter] = useState<"All" | PublicFacilityType>("All");
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);

  const displayTitle =
    title ||
    (isHi ? "सार्वजनिक सुविधाएं एवं सेवा स्थल" : "Public Facilities & Service Locations");

  const { localFacilities: rawLocal, nationalLocators } = useMemo(
    () =>
      filterFacilitiesByLocation(facilities, {
        state: selectedState,
        district: selectedDistrict,
        blockOrMunicipality: selectedBlock,
        areaType,
        facilityType: facilityFilter,
        includeNationalLocators: true,
      }),
    [facilities, selectedState, selectedDistrict, selectedBlock, areaType, facilityFilter]
  );

  const localFacilities = useMemo(
    () => rawLocal.map((f) => localizePublicFacility(f, language)),
    [rawLocal, language]
  );

  const mappableFacilities = useMemo(
    () => localFacilities.filter((f) => f.lat !== null && f.lng !== null),
    [localFacilities]
  );

  const activeFacility = useMemo(() => {
    if (localFacilities.length === 0) return null;
    return (
      localFacilities.find((f) => f.id === selectedFacilityId) ||
      mappableFacilities[0] ||
      localFacilities[0]
    );
  }, [localFacilities, mappableFacilities, selectedFacilityId]);

  const mapBounds = useMemo((): GeoBoundingBox => {
    if (selectedDistrict !== "All") {
      const distBox = DISTRICT_BOUNDS[`${selectedState}::${selectedDistrict}`];
      if (distBox) return distBox;
    }
    if (mappableFacilities.length > 0) {
      const lats = mappableFacilities.map((f) => f.lat as number);
      const lngs = mappableFacilities.map((f) => f.lng as number);
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLng = Math.min(...lngs);
      const maxLng = Math.max(...lngs);
      if (maxLat - minLat > 0.05 || maxLng - minLng > 0.05) {
        const stateBox = getStateProfileByName(selectedState)?.bounds;
        if (stateBox) return stateBox;
      }
      return {
        latMin: minLat - 0.12,
        latMax: maxLat + 0.12,
        lngMin: minLng - 0.12,
        lngMax: maxLng + 0.12,
      };
    }
    return getStateProfileByName(selectedState)?.bounds || INDIA_GEO_BOUNDS;
  }, [selectedState, selectedDistrict, mappableFacilities]);

  const locationLabel =
    selectedDistrict !== "All"
      ? `${localizeDistrictName(selectedDistrict, language)}, ${localizeStateName(selectedState, language)}`
      : localizeStateName(selectedState, language);

  return (
    <section
      aria-labelledby="facility-explorer-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3
            id="facility-explorer-heading"
            className="font-display text-lg font-bold text-[#0F2744]"
          >
            {displayTitle}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
            {isHi ? (
              <>
                <strong>{locationLabel}</strong> में सत्यापित सुविधाएं दिखाई जा रही हैं (
                {localFacilities.length} केंद्र · {nationalLocators.length} राष्ट्रीय लोकेटर)
              </>
            ) : (
              <>
                Showing verified facilities in <strong>{locationLabel}</strong> ({localFacilities.length}{" "}
                {localFacilities.length === 1 ? "location" : "locations"} ·{" "}
                {nationalLocators.length} nationwide official locator
                {nationalLocators.length === 1 ? "" : "s"})
              </>
            )}
          </p>
        </div>

        {/* Map / List Switcher */}
        <div
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto"
          role="group"
          aria-label={isHi ? "सुविधा दृश्य मोड" : "Facility view mode"}
        >
          <button
            type="button"
            onClick={() => setViewMode("map")}
            aria-pressed={viewMode === "map"}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === "map"
                ? "bg-white text-[#0F2744] shadow-sm font-semibold"
                : "text-slate-600 hover:text-[#0F2744]"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isHi ? "मानचित्र दृश्य" : "Map View"}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-pressed={viewMode === "list"}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === "list"
                ? "bg-white text-[#0F2744] shadow-sm font-semibold"
                : "text-slate-600 hover:text-[#0F2744]"
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isHi ? "सूची दृश्य" : "List View"}</span>
          </button>
        </div>
      </div>

      {/* Facility Category Filter Buttons */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label={isHi ? "प्रकार अनुसार सुविधाएं फ़िल्टर करें" : "Filter facilities by type"}
      >
        {FACILITY_FILTERS.map((opt) => {
          const active = facilityFilter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFacilityFilter(opt.value)}
              aria-pressed={active}
              className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "border-[#0F2744] bg-[#0F2744] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {isHi ? opt.labelHi : opt.labelEn}
            </button>
          );
        })}
      </div>

      {/* Empty Honest State when no reliable facility data exists */}
      {localFacilities.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-[#F7FAFC] p-5 space-y-2">
          <p className="text-sm font-semibold text-[#0F2744] flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>
              {isHi
                ? `${locationLabel} के लिए अभी कोई सत्यापित भौतिक सुविधा रिकॉर्ड मैप नहीं है`
                : `No verified physical facility records are currently mapped for ${locationLabel}`}
            </span>
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isHi
              ? "GovtConnect केवल पुष्टि किए गए स्रोतों वाले सत्यापित सरकारी अस्पतालों, विद्यालयों, कार्यालयों और सुविधा केंद्रों को ही प्रदर्शित करता है।"
              : `GovtConnect only displays verified public hospitals, schools, offices, and facilitation centres with confirmed sources—and never invents street addresses, opening hours, or availability.${
                  nationalLocators.length > 0
                    ? ` Use the official national locator directories below to find authorized centres in ${locationLabel}.`
                    : " Try clearing your search filter or switching to All Blocks / ULBs to view mapped centres and official locators."
                }`}
          </p>
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-1 inline-flex min-h-[36px] items-center rounded-lg bg-[#0F2744] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors cursor-pointer"
            >
              {isHi ? "फ़िल्टर रीसेट करें" : "Reset Search & Show All Facilities"}
            </button>
          )}
        </div>
      ) : viewMode === "map" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Interactive Coordinate Facility Map */}
          <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-[#F7FAFC] p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] text-slate-500 pb-2">
              <span className="font-medium text-[#0F2744]">
                {isHi ? "भू-निर्देशांक मानचित्र" : "Geo-Coordinate Map"} · {locationLabel}
              </span>
              <span className="font-mono tabular-nums">
                {mapBounds.latMin.toFixed(2)}°N–{mapBounds.latMax.toFixed(2)}°N ·{" "}
                {mapBounds.lngMin.toFixed(2)}°E–{mapBounds.lngMax.toFixed(2)}°E
              </span>
            </div>

            <svg
              viewBox="0 0 520 320"
              className="w-full h-auto rounded-md border border-slate-200 bg-white"
              role="group"
              aria-label={`${locationLabel} facility map`}
            >
              {[64, 128, 192, 256].map((yPos) => (
                <line
                  key={`h-${yPos}`}
                  x1="0"
                  y1={yPos}
                  x2="520"
                  y2={yPos}
                  stroke="#F1F5F9"
                  strokeWidth="1"
                />
              ))}
              {[104, 208, 312, 416].map((xPos) => (
                <line
                  key={`v-${xPos}`}
                  x1={xPos}
                  y1="0"
                  x2={xPos}
                  y2="320"
                  stroke="#F1F5F9"
                  strokeWidth="1"
                />
              ))}

              <rect
                x="28"
                y="24"
                width="464"
                height="272"
                rx="8"
                fill="#F8FAFC"
                stroke="#E2E8F0"
                strokeDasharray="4 4"
              />

              {mappableFacilities.map((fac, idx) => {
                const { x, y } = projectCoord(
                  fac.lat as number,
                  fac.lng as number,
                  mapBounds,
                  520,
                  320,
                  42
                );
                const offsetX = ((idx % 3) - 1) * 7;
                const offsetY = (Math.floor(idx / 3) % 2 === 0 ? -1 : 1) * 5;
                const px = Math.min(486, Math.max(34, x + offsetX));
                const py = Math.min(286, Math.max(34, y + offsetY));
                const isSelected = activeFacility?.id === fac.id;
                const pinColor = getMarkerColor(fac.facilityType);

                return (
                  <g
                    key={fac.id}
                    onClick={() => setSelectedFacilityId(fac.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedFacilityId(fac.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${fac.name} (${fac.facilityTypeLabel})`}
                    aria-pressed={isSelected}
                    className="cursor-pointer focus:outline-none"
                  >
                    <title>{`${fac.name} — ${fac.address}`}</title>
                    {isSelected && (
                      <circle
                        cx={px}
                        cy={py}
                        r={16}
                        fill={pinColor}
                        fillOpacity={0.14}
                        stroke={pinColor}
                        strokeWidth={1.2}
                      />
                    )}
                    <circle
                      cx={px}
                      cy={py}
                      r={isSelected ? 9 : 7}
                      fill={pinColor}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                    <text
                      x={px}
                      y={py + 2.8}
                      textAnchor="middle"
                      fontSize="7.5"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Quick Marker Selector Buttons */}
            <div className="pt-2.5 flex flex-wrap gap-1.5">
              {mappableFacilities.map((fac, idx) => {
                const isSelected = activeFacility?.id === fac.id;
                return (
                  <button
                    key={fac.id}
                    type="button"
                    onClick={() => setSelectedFacilityId(fac.id)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer max-w-[210px] truncate ${
                      isSelected
                        ? "border-[#0F2744] bg-[#0F2744] text-white font-semibold"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span className="tabular-nums font-mono mr-1">{idx + 1}.</span>
                    {fac.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Facility Details Panel */}
          <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-between space-y-4">
            {activeFacility ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                  <span className="font-semibold text-[#1D4ED8] inline-flex items-center gap-1">
                    <FacilityIcon type={activeFacility.facilityType} className="h-3.5 w-3.5" />
                    <span>
                      {localizeFacilityTypeLabel(
                        activeFacility.facilityType,
                        FACILITY_TYPE_LABELS[activeFacility.facilityType],
                        language
                      )}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>{localizeOption("governmentLevel", activeFacility.governmentLevel, language)}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="capitalize">
                    {activeFacility.areaType === "both"
                      ? isHi ? "शहरी एवं ग्रामीण" : "Urban & Rural"
                      : isHi
                      ? activeFacility.areaType === "urban" ? "शहरी क्षेत्र" : "ग्रामीण क्षेत्र"
                      : `${activeFacility.areaType} area`}
                  </span>
                </div>

                <h4 className="font-display text-base font-bold text-[#0F2744] leading-snug">
                  {activeFacility.name}
                </h4>

                <dl className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <dt className="font-medium text-slate-500 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>{isHi ? "पता" : "Address"}</span>
                    </dt>
                    <dd className="mt-0.5 text-slate-700 leading-relaxed">
                      {activeFacility.address}
                    </dd>
                  </div>

                  <div>
                    <dt className="font-medium text-slate-500 flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>{isHi ? "कार्य समय" : "Working Hours"}</span>
                    </dt>
                    <dd className="mt-0.5 text-slate-700 font-medium">
                      {activeFacility.workingHours || activeFacility.openingHours}
                    </dd>
                  </div>

                  {(activeFacility.helpline || activeFacility.contactInfo) && (
                    <div>
                      <dt className="font-medium text-slate-500 flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>{isHi ? "हेल्पलाइन / संपर्क" : "Helpline / Contact"}</span>
                      </dt>
                      <dd className="mt-0.5 text-slate-700 font-mono font-semibold">
                        {activeFacility.helpline || activeFacility.contactInfo}
                      </dd>
                    </div>
                  )}

                  {(activeFacility.services || []).length > 0 && (
                    <div>
                      <dt className="font-medium text-slate-500">
                        {isHi ? "उपलब्ध सेवाएं" : "Services Offered"}
                      </dt>
                      <dd className="mt-1 flex flex-wrap gap-1">
                        {(activeFacility.services || []).map((svc, i) => (
                          <span
                            key={i}
                            className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                          >
                            {svc}
                          </span>
                        ))}
                      </dd>
                    </div>
                  )}

                  <div>
                    <dt className="font-medium text-slate-500">
                      {isHi ? "स्रोत / विवरण" : "Official Source"}
                    </dt>
                    <dd className="mt-0.5 text-slate-600 leading-relaxed">
                      {activeFacility.eligibilityOrNote || activeFacility.sourceName}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                {isHi ? "विवरण देखने के लिए मानचित्र पर एक मार्कर चुनें।" : "Select a marker on the map to inspect details."}
              </p>
            )}

            {(activeFacility?.officialPortal || activeFacility?.sourceUrl) && (
              <a
                href={activeFacility.officialPortal || activeFacility.sourceUrl || undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors"
              >
                <span>{isHi ? "आधिकारिक पोर्टल देखें" : "View on Official Portal"}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      ) : (
        /* List View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {localFacilities.map((fac) => (
            <article
              key={fac.id}
              className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 flex flex-col justify-between hover:border-blue-300 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1D4ED8] inline-flex items-center gap-1">
                    <FacilityIcon type={fac.facilityType} className="h-3.5 w-3.5" />
                    <span>
                      {localizeFacilityTypeLabel(
                        fac.facilityType,
                        FACILITY_TYPE_LABELS[fac.facilityType],
                        language
                      )}
                    </span>
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {localizeOption("governmentLevel", fac.governmentLevel, language)}
                  </span>
                </div>

                <h4 className="font-display text-sm font-bold text-[#0F2744] leading-snug">
                  {fac.name}
                </h4>

                <p className="text-xs text-slate-600 flex items-start gap-1.5 leading-relaxed">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{fac.address}</span>
                </p>

                <p className="text-xs text-slate-600 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>{fac.workingHours || fac.openingHours}</span>
                </p>

                {(fac.services || []).length > 0 ? (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {(fac.services || []).slice(0, 3).map((s, i) => (
                      <span
                        key={i}
                        className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700"
                      >
                        {s}
                      </span>
                    ))}
                    {(fac.services || []).length > 3 && (
                      <span className="text-[10px] text-slate-500 self-center">
                        +{(fac.services || []).length - 3} {isHi ? "और" : "more"}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 pt-1">
                    {fac.eligibilityOrNote || fac.sourceName}
                  </p>
                )}
              </div>

              {(fac.officialPortal || fac.sourceUrl) && (
                <a
                  href={fac.officialPortal || fac.sourceUrl || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[34px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#0F2744] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2744] hover:bg-[#0F2744] hover:text-white transition-colors"
                >
                  <span>{isHi ? "आधिकारिक स्रोत" : "Official Source"}</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Nationwide Official Locators Card */}
      {nationalLocators.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
            {isHi
              ? "अखिल भारतीय अधिकृत लोकेटर निर्देशिकाएं"
              : "Nationwide Authorized Official Locators"}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {nationalLocators.map((loc) => (
              <a
                key={loc.id}
                href={loc.officialPortal || loc.sourceUrl || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-200 bg-white p-3 hover:border-[#0F2744] transition-colors flex items-start justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#0F2744]">{loc.name}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {loc.eligibilityOrNote || loc.address}
                  </p>
                </div>
                <ExternalLink className="h-3.5 w-3.5 text-[#0F2744] shrink-0 mt-0.5" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
