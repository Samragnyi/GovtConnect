"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Info, Sparkles } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { getLifeStageRecommendations } from "@/lib/citizen-assistance";
import { useTouchHighlight } from "@/lib/use-touch-highlight";
import type { Scheme } from "@/lib/types";

export function LifeStageDiscoverySection({
  schemes,
  initialAge = null,
  initialStudent = false,
  initialFarmer = false,
  initialEntrepreneur = false,
  initialDisability = false,
  initialGender = "",
  initialResidence = "",
  compact = false,
}: {
  schemes: Scheme[];
  initialAge?: number | null;
  initialStudent?: boolean;
  initialFarmer?: boolean;
  initialEntrepreneur?: boolean;
  initialDisability?: boolean;
  initialGender?: string;
  initialResidence?: string;
  compact?: boolean;
}) {
  const { language, t, ui } = useApp();
  const { isTouched, getTouchProps } = useTouchHighlight();
  const [ageInput, setAgeInput] = useState<string>(
    initialAge !== null && !Number.isNaN(initialAge) ? String(initialAge) : ""
  );
  const [isStudent, setIsStudent] = useState(initialStudent);
  const [isFarmer, setIsFarmer] = useState(initialFarmer);
  const [isEntrepreneur, setIsEntrepreneur] = useState(initialEntrepreneur);
  const [hasDisability, setHasDisability] = useState(initialDisability);
  const [isWoman, setIsWoman] = useState(
    initialGender.toLowerCase() === "female"
  );
  const [isRural, setIsRural] = useState(initialResidence === "rural");

  const parsedAge = useMemo(() => {
    const trimmed = ageInput.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    if (!Number.isFinite(n) || n < 0 || n > 120) return null;
    return Math.round(n);
  }, [ageInput]);

  const recommendations = useMemo(
    () =>
      getLifeStageRecommendations(
        {
          age: parsedAge,
          isStudent,
          isFarmer,
          isEntrepreneur,
          hasDisability,
          gender: isWoman
            ? "Female"
            : initialGender.toLowerCase() === "male" ||
              initialGender.toLowerCase() === "other"
            ? initialGender
            : "",
          residenceType: isRural ? "rural" : "",
        },
        schemes
      ),
    [
      parsedAge,
      isStudent,
      isFarmer,
      isEntrepreneur,
      hasDisability,
      isWoman,
      initialGender,
      isRural,
      schemes,
    ]
  );

  const circumstanceToggles = [
    {
      id: "student",
      label: ui.homepage.lifeStageStudent,
      active: isStudent,
      toggle: () => setIsStudent((v) => !v),
    },
    {
      id: "woman",
      label: ui.homepage.lifeStageWoman,
      active: isWoman,
      toggle: () => setIsWoman((v) => !v),
    },
    {
      id: "farmer",
      label: ui.homepage.lifeStageFarmer,
      active: isFarmer,
      toggle: () => setIsFarmer((v) => !v),
    },
    {
      id: "entrepreneur",
      label: ui.homepage.lifeStageEntrepreneur,
      active: isEntrepreneur,
      toggle: () => setIsEntrepreneur((v) => !v),
    },
    {
      id: "rural",
      label: ui.homepage.lifeStageRural,
      active: isRural,
      toggle: () => setIsRural((v) => !v),
    },
    {
      id: "disability",
      label: ui.homepage.lifeStageDisability,
      active: hasDisability,
      toggle: () => setHasDisability((v) => !v),
    },
  ];

  return (
    <section
      aria-labelledby="life-stage-discovery-heading"
      className={
        compact
          ? "rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
          : "mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-6"
      }
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>{ui.homepage.lifeStageKicker}</span>
          </div>
          <h2
            id="life-stage-discovery-heading"
            className={
              compact
                ? "font-display text-xl font-bold text-[#0F2744]"
                : "text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]"
            }
          >
            {t.lifeStage.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {t.lifeStage.subtitle}
          </p>
        </div>

        <Link
          href="/eligibility"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] transition-colors whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.lifeStage.checkEligibilityCta}</span>
        </Link>
      </div>

      {/* Interactive Age + Circumstances Controls */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-3 space-y-1.5">
            <label
              htmlFor={compact ? "dashboard-life-age" : "home-life-age"}
              className="block text-xs font-semibold text-[#0F2744]"
            >
              {t.lifeStage.ageLabel}
            </label>
            <input
              id={compact ? "dashboard-life-age" : "home-life-age"}
              type="number"
              min={0}
              max={120}
              value={ageInput}
              onChange={(e) => setAgeInput(e.target.value)}
              placeholder={t.lifeStage.agePlaceholder}
              className="w-full min-h-[42px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#0F2744] focus:border-[#1D4ED8] focus:outline-none tabular-nums"
            />
          </div>

          <div className="lg:col-span-9 space-y-1.5">
            <p className="text-xs font-semibold text-[#0F2744]">
              {t.lifeStage.circumstancesLabel}
            </p>
            <div className="flex flex-wrap gap-2">
              {circumstanceToggles.map((item) => {
                const optKey = `life-opt:${item.id}`;
                const optTouched = isTouched(optKey);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.toggle}
                    aria-pressed={item.active}
                    {...getTouchProps(optKey)}
                    className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out will-change-transform motion-reduce:transition-none motion-reduce:transform-none hover:-translate-y-0.5 hover:scale-[1.02] hover:border-[#1D4ED8] hover:ring-2 hover:ring-[#1D4ED8]/25 hover:shadow-sm active:-translate-y-0.5 active:scale-[1.02] active:border-[#1D4ED8] active:ring-2 active:ring-[#1D4ED8]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/35 ${
                      optTouched
                        ? "relative z-10 -translate-y-0.5 scale-[1.02] ring-2 ring-[#1D4ED8]/35 shadow-sm"
                        : ""
                    } ${
                      item.active
                        ? "border-[#0F2744] bg-[#0F2744] text-white"
                        : optTouched
                        ? "border-[#1D4ED8] bg-[#F5F9FF] text-[#1D4ED8]"
                        : "border-slate-300 bg-white text-[#0F2744]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Non-Assumption Transparency Notice */}
        <p className="flex items-start gap-2 rounded-lg border border-blue-200 bg-white px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed">
          <Info className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t.lifeStage.disclaimer}</span>
        </p>
      </div>

      {/* Recommended Life-Stage Discovery Pathways */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {recommendations.map((rec) => {
          const recKey = `life-rec:${rec.id}`;
          const recTouched = isTouched(recKey);
          return (
            <article
              key={rec.id}
              {...getTouchProps(recKey)}
              className={`flex flex-col justify-between rounded-xl border bg-white p-5 space-y-4 touch-manipulation [-webkit-tap-highlight-color:transparent] transition-all duration-100 ease-out will-change-transform motion-reduce:transition-none motion-reduce:transform-none hover:-translate-y-1 hover:scale-[1.015] hover:border-[#1D4ED8] hover:ring-2 hover:ring-[#1D4ED8]/25 hover:shadow-lg hover:shadow-blue-900/10 active:-translate-y-1 active:scale-[1.015] active:border-[#1D4ED8] active:ring-2 active:ring-[#1D4ED8]/30 active:shadow-lg active:shadow-blue-900/10 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/25 ${
                recTouched
                  ? "relative z-10 -translate-y-1.5 scale-[1.015] border-[#1D4ED8] ring-2 ring-[#1D4ED8]/35 shadow-lg shadow-blue-900/15"
                  : "border-slate-200"
              }`}
            >
              <div className="space-y-2">
                <p className="font-mono text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                  {language === "hi"
                    ? `${rec.matchingSchemeCount}`.replace(/\d/g, (d) => "०१२३४५६७८९"[+d])
                    : language === "bn"
                    ? `${rec.matchingSchemeCount}`.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d])
                    : rec.matchingSchemeCount}{" "}
                  {t.lifeStage.schemesAvailable}
                </p>
                <h3 className="font-display text-base font-bold text-[#0F2744] leading-snug">
                  {rec.title[language]}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {rec.summary[language]}
                </p>
                <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 leading-relaxed">
                  {rec.whySuggested[language]}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <Link
                  href={rec.schemesFilterHref}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  <span>{t.lifeStage.exploreCta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href={rec.eligibilityHref}
                  className="text-xs font-medium text-slate-600 hover:text-[#0F2744]"
                >
                  {ui.homepage.lifeStageCheckRules}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
