"use client";

import React, { useMemo } from "react";
import { BookOpen, CheckCircle2 } from "lucide-react";
import type { Scheme } from "@/lib/types";
import type { SchemeSupplementalDetails } from "@/lib/scheme-details";
import { useApp } from "@/components/AppProvider";
import { localizeOption } from "@/lib/locales/helpers";

interface OverviewPoint {
  id: string;
  label: string;
  text: string;
}

interface WhatIsSchemeSectionProps {
  scheme: Scheme;
  details: SchemeSupplementalDetails;
  stateLabel: string;
}

function getCleanSchemeTitle(name: string): string {
  return name
    .replace(/\s*\([^)]*\)\s*$/, "")
    .replace(/\s*—\s*West Bengal\s*$/i, "")
    .trim();
}

export function WhatIsSchemeSection({
  scheme,
  details,
  stateLabel,
}: WhatIsSchemeSectionProps) {
  const { language } = useApp();

  const pick = (en: string, hi: string, bn: string) =>
    language === "hi" ? hi : language === "bn" ? bn : en;

  const shortName = useMemo(() => getCleanSchemeTitle(scheme.name), [scheme.name]);

  const points = useMemo<OverviewPoint[]>(() => {
    const t = (en: string, hi: string, bn: string) =>
      language === "hi" ? hi : language === "bn" ? bn : en;

    const endPunct = language === "en" ? "." : "।";
    const ensurePunct = (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return "";
      return /[.।!?]$/.test(trimmed) ? trimmed : `${trimmed}${endPunct}`;
    };

    const items: OverviewPoint[] = [];

    // 1. Administered by & coverage
    const govLevelLabel =
      language === "en"
        ? `${scheme.government_level} Government`
        : localizeOption("governmentLevel", scheme.government_level, language);
    items.push({
      id: "administered-by",
      label: t("Administered by", "संचालन व दायरा", "পরিচালনা ও আওতা"),
      text: ensurePunct(
        t(
          `${govLevelLabel} initiative under ${scheme.department}, covering ${stateLabel}`,
          `${govLevelLabel} की पहल, जिसे ${scheme.department} द्वारा संचालित किया जाता है (${stateLabel} में लागू)`,
          `${govLevelLabel}-এর উদ্যোগ, যা ${scheme.department} দ্বারা পরিচালিত এবং ${stateLabel} জুড়ে প্রযোজ্য`
        )
      ),
    });

    // 2. Who it is for
    const audienceList = scheme.target_beneficiaries
      .map((b) => b.trim())
      .filter(Boolean);
    if (audienceList.length > 0) {
      const audienceText = audienceList.join(", ");
      const hasEdu =
        scheme.education_requirement &&
        !/none|not required|no minimum/i.test(scheme.education_requirement) &&
        !audienceText
          .toLowerCase()
          .includes(scheme.education_requirement.slice(0, 18).toLowerCase());
      items.push({
        id: "who-it-helps",
        label: t("Who it helps", "किसके लिए है", "কাদের জন্য"),
        text: ensurePunct(
          hasEdu
            ? `${audienceText} — ${scheme.education_requirement}`
            : audienceText
        ),
      });
    }

    // 3. Key support / benefits
    const benefitLines = scheme.benefits
      .map((b) => b.trim().replace(/[.।;]+$/, ""))
      .filter(Boolean)
      .slice(0, 2);
    const supportParts: string[] = [];
    if (benefitLines.length > 0) {
      supportParts.push(ensurePunct(benefitLines.join("; ")));
    }
    if (
      scheme.financial_assistance &&
      !benefitLines
        .join(" ")
        .toLowerCase()
        .includes(scheme.financial_assistance.slice(0, 22).toLowerCase())
    ) {
      supportParts.push(ensurePunct(scheme.financial_assistance));
    }
    if (supportParts.length > 0) {
      items.push({
        id: "key-support",
        label: t("Key support", "मुख्य सहायता", "মূল সহায়তা"),
        text: supportParts.join(" "),
      });
    }

    // 4. How it works (plain-language overview)
    if (details.govtConnectOverview.trim()) {
      items.push({
        id: "how-it-works",
        label: t("How it works", "यह कैसे काम करता है", "কীভাবে কাজ করে"),
        text: ensurePunct(details.govtConnectOverview),
      });
    }

    // 5. Important to know / application cycle
    const firstLimitation = details.importantLimitations
      .map((l) => l.trim())
      .find(Boolean);
    if (firstLimitation) {
      items.push({
        id: "important-note",
        label: t("Good to know", "ध्यान रखने योग्य बात", "জেনে রাখা ভালো"),
        text: ensurePunct(firstLimitation),
      });
    } else if (scheme.opening_date || scheme.official_source) {
      items.push({
        id: "access-cycle",
        label: t("How to access", "आवेदन माध्यम", "আবেদনের মাধ্যম"),
        text: ensurePunct(
          t(
            `Apply via ${scheme.official_source}${scheme.opening_date ? ` (${scheme.opening_date})` : ""}`,
            `${scheme.official_source} के माध्यम से आवेदन करें${scheme.opening_date ? ` (${scheme.opening_date})` : ""}`,
            `${scheme.official_source}-এর মাধ্যমে আবেদন করুন${scheme.opening_date ? ` (${scheme.opening_date})` : ""}`
          )
        ),
      });
    }

    return items;
  }, [scheme, details, stateLabel, language]);

  return (
    <section
      id="what-is-scheme"
      aria-labelledby="what-is-scheme-heading"
      className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left intro column */}
        <div className="lg:col-span-4 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {pick("At a Glance", "संक्षिप्त परिचय", "এক নজরে")}
            </span>
          </div>

          <h2
            id="what-is-scheme-heading"
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#0F2744] leading-snug text-balance"
          >
            {pick(
              `What ${shortName} Is`,
              `${shortName} क्या है`,
              `${shortName} কী`
            )}
          </h2>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {scheme.description}
          </p>
        </div>

        {/* Right key points list */}
        <div className="lg:col-span-8 rounded-xl border border-blue-100 bg-[#F8FBFF] p-5 sm:p-6">
          <ul className="space-y-3.5">
            {points.map((point) => (
              <li key={point.id} className="flex items-start gap-3">
                <CheckCircle2
                  className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  <strong className="font-semibold text-[#0F2744]">
                    {point.label}:
                  </strong>{" "}
                  {point.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
