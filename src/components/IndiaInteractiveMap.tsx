"use client";

import React, { useMemo, useState } from "react";
import { Compass } from "lucide-react";
import {
  INDIA_INTERACTIVE_MAP_NODES,
  type IndiaRegion,
} from "@/lib/constants/location-explorer";
import { useApp } from "@/components/AppProvider";
import { localizeStateName } from "@/lib/locales/helpers";
import { REGION_NAMES_HI } from "@/lib/locales/places-hi";

const REGION_TABS: Array<{ value: IndiaRegion; labelEn: string; labelHi: string }> = [
  { value: "All", labelEn: "All India (36)", labelHi: "संपूर्ण भारत (36)" },
  { value: "North", labelEn: "North", labelHi: "उत्तर" },
  { value: "East", labelEn: "East", labelHi: "पूर्व" },
  { value: "Northeast", labelEn: "Northeast", labelHi: "पूर्वोत्तर" },
  { value: "West", labelEn: "West", labelHi: "पश्चिम" },
  { value: "Central", labelEn: "Central", labelHi: "मध्य" },
  { value: "South", labelEn: "South", labelHi: "दक्षिण" },
  { value: "Islands", labelEn: "Islands", labelHi: "द्वीप समूह" },
];

export function IndiaInteractiveMap({
  selectedState,
  onSelectState,
}: {
  selectedState: string;
  onSelectState: (stateName: string) => void;
}) {
  const { language } = useApp();
  const isHi = language === "hi";
  const [regionFilter, setRegionFilter] = useState<IndiaRegion>("All");
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const activeNode = useMemo(
    () =>
      INDIA_INTERACTIVE_MAP_NODES.find(
        (n) => n.state === (hoveredState || selectedState)
      ) || INDIA_INTERACTIVE_MAP_NODES[0],
    [hoveredState, selectedState]
  );

  const dispSelectedState = localizeStateName(selectedState, language);
  const dispActiveNodeState = localizeStateName(activeNode.state, language);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#0F2744] flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>
              {isHi
                ? "भारत का इंटरैक्टिव मानचित्र — 28 राज्य और 8 केंद्र शासित प्रदेश"
                : "Interactive Map of India — 28 States & 8 Union Territories"}
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {isHi
              ? "स्थानीय योजनाओं, विभागों और नागरिक सुविधा केंद्रों की जांच के लिए किसी भी राज्य या केंद्र शासित प्रदेश पर क्लिक करें।"
              : "Click any state or union territory tile to inspect local schemes, departments, and public facilities."}
          </p>
        </div>

        <div className="text-xs text-slate-600 tabular-nums">
          {hoveredState ? (
            <span>
              {isHi ? "संकेतित:" : "Hovering:"}{" "}
              <strong className="text-[#0F2744]">{dispActiveNodeState}</strong> (
              {isHi
                ? activeNode.type === "Union Territory"
                  ? "केंद्र शासित प्रदेश"
                  : "राज्य"
                : activeNode.type}
              )
            </span>
          ) : (
            <span>
              {isHi ? "चयनित:" : "Selected:"}{" "}
              <strong className="text-[#1D4ED8]">{dispSelectedState}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Region Filter Segmented Control */}
      <div
        className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        role="group"
        aria-label={isHi ? "मानचित्र पर क्षेत्र हाइलाइट करें" : "Highlight region on India map"}
      >
        {REGION_TABS.map((tab) => {
          const active = regionFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setRegionFilter(tab.value)}
              aria-pressed={active}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? "bg-white text-[#0F2744] shadow-sm font-semibold"
                  : "text-slate-600 hover:text-[#0F2744]"
              }`}
            >
              {isHi ? tab.labelHi : tab.labelEn}
            </button>
          );
        })}
      </div>

      {/* Interactive SVG Map */}
      <div className="w-full overflow-hidden rounded-lg border border-slate-200 bg-[#F7FAFC] p-3">
        <svg
          viewBox="0 0 400 392"
          className="w-full h-auto max-h-[420px] mx-auto select-none"
          role="group"
          aria-label={
            isHi
              ? "क्लिक करने योग्य राज्यों वाला इंटरैक्टिव भारत मानचित्र"
              : "Interactive India map with clickable states and union territories"
          }
        >
          {/* Geographic framing lines */}
          <rect
            x="16"
            y="326"
            width="54"
            height="42"
            rx="6"
            fill="none"
            stroke="#CBD5E1"
            strokeDasharray="3 3"
          />
          <text x="43" y="365" textAnchor="middle" fontSize="6.5" fill="#64748B">
            {isHi ? "अरब सागर" : "Arabian Sea"}
          </text>

          <rect
            x="310"
            y="314"
            width="60"
            height="62"
            rx="6"
            fill="none"
            stroke="#CBD5E1"
            strokeDasharray="3 3"
          />
          <text x="340" y="373" textAnchor="middle" fontSize="6.5" fill="#64748B">
            {isHi ? "बंगाल की खाड़ी" : "Bay of Bengal"}
          </text>

          {INDIA_INTERACTIVE_MAP_NODES.map((node) => {
            const isSelected = selectedState === node.state;
            const matchesRegion =
              regionFilter === "All" || node.region === regionFilter;
            const isHovered = hoveredState === node.state;
            const stateLocName = localizeStateName(node.state, language);

            let fill = "#FFFFFF";
            let stroke = "#CBD5E1";
            let textColor = "#0F2744";

            if (isSelected) {
              fill = "#1D4ED8";
              stroke = "#0F2744";
              textColor = "#FFFFFF";
            } else if (node.pilot && matchesRegion) {
              fill = "#DBEAFE";
              stroke = "#2563EB";
            } else if (!matchesRegion) {
              fill = "#F1F5F9";
              stroke = "#E2E8F0";
              textColor = "#94A3B8";
            } else if (isHovered) {
              fill = "#EFF6FF";
              stroke = "#1D4ED8";
            }

            return (
              <g
                key={node.state}
                onClick={() => onSelectState(node.state)}
                onMouseEnter={() => setHoveredState(node.state)}
                onMouseLeave={() => setHoveredState(null)}
                onFocus={() => setHoveredState(node.state)}
                onBlur={() => setHoveredState(null)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectState(node.state);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`${stateLocName} (${node.type})`}
                aria-pressed={isSelected}
                className="cursor-pointer focus:outline-none"
              >
                <title>{`${stateLocName} (${node.type})`}</title>
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx={5}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2 : isHovered ? 1.6 : 1.1}
                />
                <text
                  x={node.x + node.w / 2}
                  y={node.y + node.h / 2 + 3.5}
                  textAnchor="middle"
                  fontSize={node.w < 30 ? "8.5" : "9.5"}
                  fontWeight={isSelected || node.pilot ? "700" : "600"}
                  fill={textColor}
                >
                  {node.abbr}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 pt-1">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-[#1D4ED8]" aria-hidden="true" />
            {isHi ? "चयनित क्षेत्र" : "Selected Region"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-[#DBEAFE] border border-[#2563EB]" aria-hidden="true" />
            {isHi
              ? "पश्चिम बंगाल पायलट (गहन जिला व सुविधा कवरेज)"
              : "West Bengal Pilot (Deep District & Facility Coverage)"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-white border border-slate-300" aria-hidden="true" />
            {isHi
              ? "अखिल भारतीय + विस्तारित राज्य कवरेज"
              : "All-India + Expanding State Coverage"}
          </span>
        </div>
        <span className="tabular-nums text-slate-500">
          {isHi ? "36/36 राज्य व केंद्र शासित प्रदेश मैप किए गए" : "36/36 States & UTs Mapped"}
        </span>
      </div>
    </div>
  );
}
