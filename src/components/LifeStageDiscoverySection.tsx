"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Info, Sparkles } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { getLifeStageRecommendations } from "@/lib/citizen-assistance";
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
  const { language, t } = useApp();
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
          gender: isWoman ? "Female" : "",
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
      isRural,
      schemes,
    ]
  );

  const circumstanceToggles = [
    {
      id: "student",
      label:
        language === "hi"
          ? "छात्र / विद्यार्थी"
          : language === "bn"
          ? "ছাত্র / ছাত্রী"
          : "Student",
      active: isStudent,
      toggle: () => setIsStudent((v) => !v),
    },
    {
      id: "woman",
      label:
        language === "hi"
          ? "महिला / परिवार"
          : language === "bn"
          ? "নারী / পরিবার"
          : "Woman / Family",
      active: isWoman,
      toggle: () => setIsWoman((v) => !v),
    },
    {
      id: "farmer",
      label:
        language === "hi"
          ? "किसान"
          : language === "bn"
          ? "কৃষক"
          : "Farmer",
      active: isFarmer,
      toggle: () => setIsFarmer((v) => !v),
    },
    {
      id: "entrepreneur",
      label:
        language === "hi"
          ? "स्वरोजगार / व्यवसाय"
          : language === "bn"
          ? "উদ্যোক্তা / স্বনির্ভর"
          : "Self-Employed / SHG",
      active: isEntrepreneur,
      toggle: () => setIsEntrepreneur((v) => !v),
    },
    {
      id: "rural",
      label:
        language === "hi"
          ? "ग्रामीण निवासी"
          : language === "bn"
          ? "গ্রামীণ বাসিন্দা"
          : "Rural Resident",
      active: isRural,
      toggle: () => setIsRural((v) => !v),
    },
    {
      id: "disability",
      label:
        language === "hi"
          ? "दिव्यांगजन"
          : language === "bn"
          ? "বিশেষভাবে সক্ষম"
          : "Person with Disability",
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
            <span>
              {language === "hi" ? "जीवन-चरण खोज" : "Life-Stage Discovery"}
            </span>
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
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-blue-200 bg-[#F5F9FF] px-4 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100/70 whitespace-nowrap shrink-0"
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
              {circumstanceToggles.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.toggle}
                  aria-pressed={item.active}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    item.active
                      ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                      : "border-slate-300 bg-white text-[#0F2744] hover:border-blue-300"
                  }`}
                >
                  {item.label}
                </button>
              ))}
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
        {recommendations.map((rec) => (
          <article
            key={rec.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 space-y-4 hover:border-blue-300 transition-colors"
          >
            <div className="space-y-2">
              <p className="font-mono text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                {rec.matchingSchemeCount} {t.lifeStage.schemesAvailable}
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
                {language === "hi" ? "पात्रता नियम" : "Check Rules"}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
