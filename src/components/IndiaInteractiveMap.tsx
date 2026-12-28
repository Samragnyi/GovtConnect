"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Compass } from "lucide-react";
import {
  INDIA_INTERACTIVE_MAP_NODES,
  type IndiaRegion,
} from "@/lib/constants/location-explorer";
import { useApp } from "@/components/AppProvider";
import { localizeStateName } from "@/lib/locales/helpers";

const RealisticIndiaSvgMap = dynamic(
  () =>
    import("@/components/RealisticIndiaSvgMap").then(
      (m) => m.RealisticIndiaSvgMap
    ),
  {
    ssr: false,
    loading: () => (
      <div className="aspect-[4/4.3] max-h-[520px] w-full rounded-xl bg-slate-100/80 animate-pulse" />
    ),
  }
);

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

      {/* Interactive Realistic Geographic SVG Map */}
      <RealisticIndiaSvgMap
        selectedState={selectedState}
        onSelectState={onSelectState}
        regionFilter={regionFilter}
        onHoverStateChange={setHoveredState}
        maxHeightClass="max-h-[460px]"
        ariaLabel={
          isHi
            ? "क्लिक करने योग्य राज्यों वाला इंटरैक्टिव भारत मानचित्र"
            : "Interactive India map with clickable states and union territories"
        }
      />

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
            <span
              className="inline-block h-3 w-3 rounded bg-gradient-to-br from-[#FCD5A8] via-[#BFE6C8] to-[#BBDDF5] border border-slate-400/70"
              aria-hidden="true"
            />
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
