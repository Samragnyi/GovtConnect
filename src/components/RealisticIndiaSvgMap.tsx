"use client";

import React, { useMemo, useState } from "react";
import {
  INDIA_STATE_GEO_PATHS,
  type IndiaStateGeoPath,
} from "@/lib/constants/india-map-paths";
import type { IndiaRegion } from "@/lib/constants/location-explorer";
import { useApp } from "@/components/AppProvider";
import { localizeStateName } from "@/lib/locales/helpers";

export interface RealisticIndiaSvgMapProps {
  selectedState: string;
  onSelectState: (stateName: string) => void;
  regionFilter?: IndiaRegion;
  maxHeightClass?: string;
  ariaLabel?: string;
  onHoverStateChange?: (stateName: string | null) => void;
}

export function RealisticIndiaSvgMap({
  selectedState,
  onSelectState,
  regionFilter = "All",
  maxHeightClass = "max-h-[430px]",
  ariaLabel,
  onHoverStateChange,
}: RealisticIndiaSvgMapProps) {
  const { language } = useApp();
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  const setHovered = (name: string | null) => {
    setHoveredState(name);
    onHoverStateChange?.(name);
  };

  // Render non-selected states first, hovered next, and selected state last so active borders sit cleanly on top
  const orderedStates = useMemo(() => {
    return [...INDIA_STATE_GEO_PATHS].sort((a, b) => {
      const score = (item: IndiaStateGeoPath) => {
        if (item.state === selectedState) return 3;
        if (item.state === hoveredState) return 2;
        if (item.isSmallMarker) return 1;
        return 0;
      };
      return score(a) - score(b);
    });
  }, [selectedState, hoveredState]);

  const hoveredInfo = useMemo(() => {
    if (!hoveredState) return null;
    return INDIA_STATE_GEO_PATHS.find((s) => s.state === hoveredState) || null;
  }, [hoveredState]);

  const selectedInfo = useMemo(() => {
    return (
      INDIA_STATE_GEO_PATHS.find((s) => s.state === selectedState) ||
      INDIA_STATE_GEO_PATHS[0]
    );
  }, [selectedState]);

  const activeBannerInfo = hoveredInfo || selectedInfo;

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-gradient-to-b from-[#F0F6FC] via-[#EAF2FA] to-[#E2ECF7] p-2 sm:p-3">
      {/* Subtle floating cartographic readout in open top-right area */}
      <div
        aria-live="polite"
        className="pointer-events-none sm:absolute sm:right-3 sm:top-3 z-10 mb-2 sm:mb-0 rounded-lg border border-slate-200/90 bg-white/95 px-3 py-2 shadow-sm backdrop-blur-sm sm:max-w-[220px]"
      >
        <p className="text-[11px] font-medium text-slate-500">
          {hoveredInfo
            ? pick("Inspecting territory", "चयनित क्षेत्र देखें", "অঞ্চল দেখুন")
            : pick("Active selection", "सक्रिय चयन", "নির্বাচিত অঞ্চল")}
        </p>
        <p className="text-xs sm:text-sm font-bold text-[#0F2744] truncate">
          {localizeStateName(activeBannerInfo.state, language)}
        </p>
        <p className="text-[11px] text-slate-500">
          {activeBannerInfo.type === "Union Territory"
            ? pick("Union Territory", "केंद्र शासित प्रदेश", "কেন্দ্রশাসিত অঞ্চল")
            : pick("State", "राज्य", "রাজ্য")}
          {activeBannerInfo.pilot
            ? ` · ${pick("Deep District Pilot", "जिला पायलट", "জেলা পাইলট")}`
            : ""}
        </p>
      </div>

      <svg
        viewBox="0 0 600 660"
        className={`w-full h-auto ${maxHeightClass} mx-auto select-none`}
        role="group"
        aria-label={
          ariaLabel ||
          pick(
            "Interactive geographic map of India showing 28 states and 8 union territories",
            "28 राज्यों और 8 केंद्र शासित प्रदेशों वाला भारत का संवादात्मक भौगोलिक मानचित्र",
            "২৮টি রাজ্য ও ৮টি কেন্দ্রশাসিত অঞ্চলের ভারতের ভৌগোলিক মানচিত্র"
          )
        }
      >
        <defs>
          {/* Coastal relief drop shadow under India landmass */}
          <filter
            id="india-landmass-shadow"
            x="-8%"
            y="-8%"
            width="116%"
            height="116%"
          >
            <feDropShadow
              dx="0"
              dy="3"
              stdDeviation="4.5"
              floodColor="#0F2744"
              floodOpacity="0.14"
            />
          </filter>

          {/* Subtle cartographic surface fills */}
          <linearGradient id="india-land-default" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F4F7FB" />
          </linearGradient>

          <linearGradient id="india-land-hover" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#DBEAFE" />
          </linearGradient>

          <linearGradient id="india-land-pilot" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E0ECFF" />
            <stop offset="100%" stopColor="#C7DDFE" />
          </linearGradient>

          <linearGradient id="india-land-selected" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E40AF" />
          </linearGradient>

          <linearGradient id="india-land-dimmed" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
        </defs>

        {/* Subtle latitude / longitude graticule grid */}
        <g stroke="#CFDFF0" strokeWidth="0.7" strokeDasharray="3 4" opacity="0.8">
          <line x1="20" y1="120" x2="580" y2="120" />
          <line x1="20" y1="240" x2="580" y2="240" />
          <line x1="20" y1="360" x2="580" y2="360" />
          <line x1="20" y1="480" x2="580" y2="480" />
          <line x1="20" y1="590" x2="580" y2="590" />
          <line x1="120" y1="16" x2="120" y2="644" />
          <line x1="240" y1="16" x2="240" y2="644" />
          <line x1="360" y1="16" x2="360" y2="644" />
          <line x1="480" y1="16" x2="480" y2="644" />
        </g>

        {/* Minimalist cartographic compass rose in open top-left margin */}
        <g transform="translate(56, 58)" opacity="0.72" aria-hidden="true">
          <circle cx="0" cy="0" r="18" fill="none" stroke="#94A3B8" strokeWidth="0.8" />
          <circle cx="0" cy="0" r="2.2" fill="#1D4ED8" />
          <polygon points="0,-16 3,-3 -3,-3" fill="#0F2744" />
          <polygon points="0,16 3,3 -3,3" fill="#94A3B8" />
          <polygon points="16,0 3,3 3,-3" fill="#94A3B8" />
          <polygon points="-16,0 -3,3 -3,-3" fill="#94A3B8" />
          <text
            x="0"
            y="-21"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill="#0F2744"
          >
            N
          </text>
        </g>

        {/* Maritime Waterbody Labels */}
        <g
          fill="#64748B"
          fontSize="10.5"
          fontStyle="italic"
          letterSpacing="0.06em"
          opacity="0.85"
          aria-hidden="true"
        >
          <text x="68" y="486" textAnchor="middle">
            {pick("ARABIAN", "अरब", "আরব")}
          </text>
          <text x="68" y="499" textAnchor="middle">
            {pick("SEA", "सागर", "সাগর")}
          </text>

          <text x="372" y="476" textAnchor="middle">
            {pick("BAY OF", "बंगाल की", "বঙ্গোপসাগর")}
          </text>
          {language !== "bn" && (
            <text x="372" y="489" textAnchor="middle">
              {pick("BENGAL", "खाड़ी", "")}
            </text>
          )}

          <text x="236" y="636" textAnchor="middle" fontSize="10">
            {pick("INDIAN OCEAN", "हिन्द महासागर", "ভারত মহাসাগর")}
          </text>
        </g>

        {/* Subtle island sea boundary frames */}
        <g stroke="#B8CDE3" strokeWidth="0.9" strokeDasharray="3 3" fill="none" opacity="0.85">
          <rect x="94" y="576" width="52" height="50" rx="8" />
          <rect x="466" y="474" width="60" height="92" rx="10" />
        </g>

        {/* Landmass coastal relief halo */}
        <g filter="url(#india-landmass-shadow)" aria-hidden="true">
          {INDIA_STATE_GEO_PATHS.map((node) => (
            <path
              key={`shadow-${node.state}`}
              d={node.d}
              fill="#FFFFFF"
              stroke="#94A3B8"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          ))}
        </g>

        {/* Interactive State & UT Geographic Polygons */}
        {orderedStates.map((node) => {
          const isSelected = selectedState === node.state;
          const isHovered = hoveredState === node.state;
          const matchesRegion =
            regionFilter === "All" || node.region === regionFilter;
          const localizedName = localizeStateName(node.state, language);

          let fillUrl = "url(#india-land-default)";
          let strokeColor = "#94A3B8";
          let strokeWidth = 0.85;
          let labelColor = "#0F2744";
          let haloColor = "#FFFFFF";

          if (isSelected) {
            fillUrl = "url(#india-land-selected)";
            strokeColor = "#0F2744";
            strokeWidth = 1.6;
            labelColor = "#FFFFFF";
            haloColor = "#1E40AF";
          } else if (!matchesRegion) {
            fillUrl = "url(#india-land-dimmed)";
            strokeColor = "#CBD5E1";
            strokeWidth = 0.7;
            labelColor = "#94A3B8";
            haloColor = "#F1F5F9";
          } else if (isHovered) {
            fillUrl = "url(#india-land-hover)";
            strokeColor = "#1D4ED8";
            strokeWidth = 1.4;
            labelColor = "#1E3A8A";
            haloColor = "#EFF6FF";
          } else if (node.pilot) {
            fillUrl = "url(#india-land-pilot)";
            strokeColor = "#2563EB";
            strokeWidth = 1.15;
            labelColor = "#1E3A8A";
            haloColor = "#DBEAFE";
          }

          const hasLeader =
            node.isSmallMarker &&
            (Math.abs(node.labelX - node.cx) > 6 ||
              Math.abs(node.labelY - node.cy) > 6);

          return (
            <g
              key={node.state}
              onClick={() => onSelectState(node.state)}
              onMouseEnter={() => setHovered(node.state)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(node.state)}
              onBlur={() => setHovered(null)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectState(node.state);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`${localizedName} (${node.type})`}
              aria-pressed={isSelected}
              className="cursor-pointer focus:outline-none"
            >
              <title>{`${localizedName} (${node.type})`}</title>

              <path
                d={node.d}
                fill={fillUrl}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                strokeLinejoin="round"
                strokeLinecap="round"
                className="transition-colors duration-150"
              />

              {/* Generous accessible hit target & pin dot for tiny UTs / island territories */}
              {node.isSmallMarker && (
                <>
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r={12}
                    fill="transparent"
                  />
                  <circle
                    cx={node.cx}
                    cy={node.cy}
                    r={isSelected ? 4 : isHovered ? 3.5 : 2.8}
                    fill={
                      isSelected
                        ? "#1D4ED8"
                        : !matchesRegion
                        ? "#94A3B8"
                        : "#1D4ED8"
                    }
                    stroke="#FFFFFF"
                    strokeWidth={1.2}
                  />
                  {hasLeader && (
                    <line
                      x1={node.cx}
                      y1={node.cy}
                      x2={node.labelX}
                      y2={node.labelY - 2}
                      stroke={isSelected ? "#1D4ED8" : "#64748B"}
                      strokeWidth="0.75"
                      strokeDasharray="1.5 1.5"
                    />
                  )}
                </>
              )}

              <text
                x={node.labelX}
                y={node.labelY + 3}
                textAnchor="middle"
                fontSize={node.isSmallMarker ? "8.5" : "9.5"}
                fontWeight={isSelected || node.pilot ? "700" : "600"}
                fill={node.isSmallMarker && !isSelected ? "#0F2744" : labelColor}
                stroke={
                  node.isSmallMarker
                    ? "#FFFFFF"
                    : isSelected
                    ? haloColor
                    : haloColor
                }
                strokeWidth={node.isSmallMarker ? "2.6" : "2.2"}
                strokeLinejoin="round"
                paintOrder="stroke"
                className="pointer-events-none"
              >
                {node.abbr}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
