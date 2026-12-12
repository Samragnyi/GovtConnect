"use client";

import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, MapPin } from "lucide-react";
import type { Scheme } from "@/lib/types";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/geography";
import { useApp } from "@/components/AppProvider";
import { localizeStateName, localizeScheme, localizeOption } from "@/lib/locales/helpers";

interface MapNode {
  state: string;
  abbr: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pilot?: boolean;
}

// Clean schematic India state-grid map positioned geographically (North -> South, West -> East)
const INDIA_MAP_NODES: MapNode[] = [
  { state: "Jammu and Kashmir", abbr: "JK", x: 108, y: 16, w: 46, h: 30 },
  { state: "Ladakh", abbr: "LA", x: 158, y: 16, w: 46, h: 30 },
  { state: "Himachal Pradesh", abbr: "HP", x: 126, y: 52, w: 42, h: 28 },
  { state: "Punjab", abbr: "PB", x: 84, y: 66, w: 38, h: 28 },
  { state: "Uttarakhand", abbr: "UK", x: 172, y: 66, w: 40, h: 28 },
  { state: "Haryana", abbr: "HR", x: 96, y: 98, w: 38, h: 28 },
  { state: "Delhi (NCT)", abbr: "DL", x: 138, y: 98, w: 34, h: 28 },
  { state: "Rajasthan", abbr: "RJ", x: 38, y: 112, w: 54, h: 48 },
  { state: "Uttar Pradesh", abbr: "UP", x: 142, y: 130, w: 62, h: 36 },
  { state: "Bihar", abbr: "BR", x: 208, y: 134, w: 44, h: 32 },
  { state: "Sikkim", abbr: "SK", x: 256, y: 112, w: 30, h: 24 },
  { state: "Assam", abbr: "AS", x: 290, y: 120, w: 46, h: 28 },
  { state: "Arunachal Pradesh", abbr: "AR", x: 314, y: 86, w: 48, h: 28 },
  { state: "Gujarat", abbr: "GJ", x: 24, y: 166, w: 52, h: 40 },
  { state: "Madhya Pradesh", abbr: "MP", x: 82, y: 168, w: 68, h: 38 },
  { state: "Jharkhand", abbr: "JH", x: 204, y: 170, w: 44, h: 32 },
  { state: "West Bengal", abbr: "WB", x: 252, y: 160, w: 46, h: 44, pilot: true },
  { state: "Meghalaya", abbr: "ML", x: 292, y: 152, w: 38, h: 24 },
  { state: "Nagaland", abbr: "NL", x: 340, y: 120, w: 34, h: 24 },
  { state: "Manipur", abbr: "MN", x: 338, y: 148, w: 34, h: 24 },
  { state: "Tripura", abbr: "TR", x: 304, y: 180, w: 30, h: 24 },
  { state: "Mizoram", abbr: "MZ", x: 338, y: 176, w: 32, h: 26 },
  { state: "Maharashtra", abbr: "MH", x: 64, y: 214, w: 64, h: 44 },
  { state: "Chhattisgarh", abbr: "CG", x: 154, y: 204, w: 44, h: 42 },
  { state: "Odisha", abbr: "OD", x: 204, y: 208, w: 46, h: 40 },
  { state: "Goa", abbr: "GA", x: 56, y: 262, w: 30, h: 24 },
  { state: "Telangana", abbr: "TS", x: 132, y: 248, w: 48, h: 34 },
  { state: "Andhra Pradesh", abbr: "AP", x: 148, y: 286, w: 54, h: 38 },
  { state: "Karnataka", abbr: "KA", x: 88, y: 274, w: 46, h: 46 },
  { state: "Kerala", abbr: "KL", x: 90, y: 326, w: 38, h: 42 },
  { state: "Tamil Nadu", abbr: "TN", x: 132, y: 328, w: 50, h: 42 },
  { state: "Puducherry", abbr: "PY", x: 186, y: 338, w: 34, h: 24 },
];

export function StateDiscoverySection({
  schemes,
  title,
  subtitle,
}: {
  schemes: Scheme[];
  title: string;
  subtitle: string;
}) {
  const {
    language,
    isClientHydrated,
    currentNavId,
    getEntryPageState,
    setEntryPageState,
  } = useApp();
  const [selectedState, setSelectedState] = useState<string>(() => {
    const saved = isClientHydrated
      ? getEntryPageState<string>("home_state_discovery")
      : null;
    return saved || "West Bengal";
  });

  useLayoutEffect(() => {
    const saved = getEntryPageState<string>("home_state_discovery");
    if (!saved) return;
    queueMicrotask(() => {
      setSelectedState(saved);
    });
  }, [currentNavId, getEntryPageState]);

  useEffect(() => {
    if (!isClientHydrated) return;
    setEntryPageState("home_state_discovery", selectedState);
  }, [isClientHydrated, selectedState, setEntryPageState]);

  const stateInfo = useMemo(
    () => INDIAN_STATES_AND_UTS.find((s) => s.name === selectedState),
    [selectedState]
  );

  const matchingSchemes = useMemo(() => {
    const stateSpecific = schemes.filter(
      (s) => s.state_coverage.toLowerCase() === selectedState.toLowerCase()
    );
    const central = schemes.filter((s) => s.state_coverage === "All India");
    return {
      stateSpecific,
      central,
      combined: [...stateSpecific, ...central],
    };
  }, [schemes, selectedState]);

  const quickStates = [
    "West Bengal",
    "Maharashtra",
    "Uttar Pradesh",
    "Tamil Nadu",
    "Karnataka",
    "Bihar",
    "Odisha",
    "Delhi (NCT)",
  ];

  const localizedSelectedStateName = localizeStateName(selectedState, language);

  return (
    <section
      aria-labelledby="state-discovery-heading"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2
            id="state-discovery-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]"
          >
            {title}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
            {subtitle}
          </p>
        </div>
        <Link
          href="/states"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
        >
          {language === "hi"
            ? "पूर्ण राज्य एवं जिला एक्सप्लोरर खोलें"
            : "Open full State & District Explorer"}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Interactive India Regional Map */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {language === "hi"
                ? "इंटरैक्टिव भारत राज्य मानचित्र"
                : "Interactive India State Map"}
            </span>
            <span className="text-xs text-slate-500">
              {language === "hi"
                ? "मानचित्र में किसी राज्य पर क्लिक करें या सूची से चुनें"
                : "Click any state tile or choose from the list"}
            </span>
          </div>

          <div className="w-full overflow-hidden rounded-lg bg-[#F7FAFC] border border-slate-100 p-3">
            <svg
              viewBox="0 0 390 385"
              className="w-full h-auto max-h-[380px] mx-auto"
              role="group"
              aria-label={
                language === "hi"
                  ? "भारतीय राज्यों और केंद्र शासित प्रदेशों का इंटरैक्टिव मानचित्र"
                  : "Interactive map of Indian States and Union Territories"
              }
            >
              {INDIA_MAP_NODES.map((node) => {
                const active = selectedState === node.state;
                return (
                  <g
                    key={node.state}
                    onClick={() => setSelectedState(node.state)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedState(node.state);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${localizeStateName(node.state, language)}`}
                    aria-pressed={active}
                    className="cursor-pointer focus:outline-none"
                  >
                    <rect
                      x={node.x}
                      y={node.y}
                      width={node.w}
                      height={node.h}
                      rx={6}
                      fill={
                        active
                          ? "#1D4ED8"
                          : node.pilot
                          ? "#DBEAFE"
                          : "#FFFFFF"
                      }
                      stroke={
                        active
                          ? "#0F2744"
                          : node.pilot
                          ? "#2563EB"
                          : "#CBD5E1"
                      }
                      strokeWidth={active ? 2 : 1.2}
                    />
                    <text
                      x={node.x + node.w / 2}
                      y={node.y + node.h / 2 + 4}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={active || node.pilot ? "700" : "600"}
                      fill={active ? "#FFFFFF" : "#0F2744"}
                    >
                      {node.abbr}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded bg-[#1D4ED8]" aria-hidden="true" />
              {language === "hi" ? "चयनित राज्य" : "Selected State"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded bg-[#DBEAFE] border border-[#2563EB]" aria-hidden="true" />
              {language === "hi"
                ? "पश्चिम बंगाल पायलट (गहन कवरेज)"
                : "West Bengal Pilot (Deep Coverage)"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded bg-white border border-slate-300" aria-hidden="true" />
              {language === "hi"
                ? "केंद्रीय + राज्य कवरेज विस्तार"
                : "Central + Expanding State Coverage"}
            </span>
          </div>
        </div>

        {/* Right: State Selector + Live Scheme Preview */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="home-state-selector"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2"
              >
                {language === "hi"
                  ? "राज्य या केंद्र शासित प्रदेश चुनें (सभी 28 राज्य + 8 केंद्र शासित प्रदेश)"
                  : "Select State or Union Territory (All 28 States + 8 UTs)"}
              </label>
              <select
                id="home-state-selector"
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none"
              >
                {INDIAN_STATES_AND_UTS.map((s) => (
                  <option key={s.code} value={s.name}>
                    {localizeStateName(s.name, language)} (
                    {s.type === "Union Territory"
                      ? language === "hi"
                        ? "केंद्र शासित प्रदेश"
                        : "UT"
                      : language === "hi"
                      ? "राज्य"
                      : "State"}
                    )
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {quickStates.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSelectedState(st)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedState === st
                      ? "bg-[#0F2744] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {localizeStateName(st, language)}
                </button>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h3 className="text-lg font-bold text-[#0F2744] flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                  {localizedSelectedStateName}
                </h3>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {matchingSchemes.stateSpecific.length}{" "}
                  {language === "hi" ? "राज्य/जिला" : "State/District"} ·{" "}
                  {matchingSchemes.central.length}{" "}
                  {language === "hi" ? "केंद्रीय योजनाएं" : "Central Schemes"}
                </span>
              </div>

              <p className="text-xs text-slate-600 mb-4">
                {stateInfo?.pilotStatus === "Pilot Region (Deep Coverage)"
                  ? language === "hi"
                    ? `पश्चिम बंगाल के सभी ${stateInfo.districts.length} जिलों में गहन पायलट कवरेज सक्रिय है, जिसमें बांग्ला सहायता केंद्र (BSK) और राज्य कल्याणकारी योजनाएं शामिल हैं।`
                    : `Deep pilot coverage active across all ${stateInfo.districts.length} districts of West Bengal, including Bangla Sahayata Kendras (BSK) and state welfare programs.`
                  : language === "hi"
                  ? `${localizedSelectedStateName} में लागू केंद्रीय सरकारी योजनाएं प्रदर्शित की जा रही हैं। ${localizedSelectedStateName} के लिए राज्य-विशिष्ट योजना निर्देशिका विस्तारित की जा रही है।`
                  : `Showing Central Government schemes applicable in ${selectedState}. State-specific scheme directory for ${selectedState} is expanding.`}
              </p>

              <ul className="divide-y divide-slate-100 border-t border-b border-slate-100">
                {matchingSchemes.combined.slice(0, 4).map((rawScheme) => {
                  const s = localizeScheme(rawScheme, language);
                  return (
                    <li key={s.scheme_id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/schemes/${s.slug}`}
                          className="text-sm font-semibold text-[#0F2744] hover:text-[#1D4ED8] truncate block"
                        >
                          {s.name}
                        </Link>
                        <p className="text-xs text-slate-500 truncate">
                          {localizeOption("governmentLevel", s.government_level, language)} · {s.department}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {s.official_url && (
                          <a
                            href={s.official_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Official portal for ${s.name}`}
                            className="text-slate-400 hover:text-[#1D4ED8] p-1"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                        <Link
                          href={`/schemes/${s.slug}`}
                          className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
                        >
                          {language === "hi" ? "विवरण →" : "Details →"}
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={`/states/${selectedState.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}`}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
            >
              {language === "hi"
                ? `${localizedSelectedStateName} पृष्ठ खोलें`
                : `Open ${selectedState} Page`}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={`/schemes?state=${encodeURIComponent(selectedState)}`}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-[#0F2744] hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              {language === "hi" ? "योजनाएं देखें" : "Browse Schemes"}
            </Link>
            <Link
              href={`/eligibility?state=${encodeURIComponent(selectedState)}`}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-[#0F2744] hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              {language === "hi" ? "पात्रता जांचें" : "Check Eligibility"}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
