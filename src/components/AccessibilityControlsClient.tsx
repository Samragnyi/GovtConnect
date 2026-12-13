"use client";

import React from "react";
import Link from "next/link";
import {
  Accessibility,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  Globe,
  Mic,
  Search,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { LANGUAGE_OPTIONS, type SupportedLanguage } from "@/lib/i18n";

export function AccessibilityControlsClient() {
  const { language, setLanguage, simplifiedMode, setSimplifiedMode, t, notify } =
    useApp();

  function handleToggleSimplified() {
    const next = !simplifiedMode;
    setSimplifiedMode(next);
    notify(
      next
        ? language === "hi"
          ? "सरल सुगम्यता मोड चालू हो गया।"
          : language === "bn"
          ? "সহজ অ্যাক্সেসিবিলিটি মোড চালু হয়েছে।"
          : "Simplified Accessibility Mode enabled."
        : language === "hi"
        ? "मानक इंटरफ़ेस बहाल हो गया।"
        : language === "bn"
        ? "সাধারণ ইন্টারফেস পুনরুদ্ধার হয়েছে।"
        : "Standard interface restored.",
      "success"
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#0F2744] flex items-center gap-3">
          <Accessibility className="h-8 w-8 text-[#1D4ED8] shrink-0" aria-hidden="true" />
          <span>{t.accessibility.title}</span>
        </h1>
        <p className="text-base text-slate-700 max-w-3xl leading-relaxed">
          {t.accessibility.subtitle}
        </p>
      </div>

      {/* Primary Interactive Simplified Mode Card */}
      <section
        aria-labelledby="simplified-mode-heading"
        className={`rounded-2xl border-2 p-6 sm:p-8 space-y-5 ${
          simplifiedMode
            ? "border-[#1D4ED8] bg-[#EFF6FF]"
            : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <h2
                id="simplified-mode-heading"
                className="font-display text-xl sm:text-2xl font-bold text-[#0F2744]"
              >
                {t.accessibility.simplifiedTitle}
              </h2>
              {simplifiedMode && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#1D4ED8] px-2.5 py-0.5 text-xs font-bold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {language === "hi" ? "सक्रिय" : language === "bn" ? "সক্রিয়" : "Active"}
                </span>
              )}
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              {t.accessibility.simplifiedDesc}
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleSimplified}
            aria-pressed={simplifiedMode}
            data-testid="toggle-simplified-mode"
            className={`min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-base font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              simplifiedMode
                ? "bg-[#0F2744] text-white hover:bg-slate-800"
                : "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
            }`}
          >
            <Accessibility className="h-5 w-5" aria-hidden="true" />
            <span>
              {simplifiedMode
                ? t.accessibility.disableSimplified
                : t.accessibility.enableSimplified}
            </span>
          </button>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-200/80 text-sm text-slate-700">
          <li className="rounded-xl border border-slate-200 bg-white p-4">
            <strong className="block text-[#0F2744]">Larger Readable Scale</strong>
            Increases root text sizing and line spacing across cards, forms, and results.
          </li>
          <li className="rounded-xl border border-slate-200 bg-white p-4">
            <strong className="block text-[#0F2744]">Clear High-Contrast Controls</strong>
            Expands touch/click targets to 46px+ and reinforces border and link visibility.
          </li>
          <li className="rounded-xl border border-slate-200 bg-white p-4">
            <strong className="block text-[#0F2744]">Focused Navigation</strong>
            Pins a plain-language shortcut bar and reduces non-essential visual motion.
          </li>
        </ul>
      </section>

      {/* Regional Language Selector */}
      <section
        aria-labelledby="language-pref-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <Globe className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
          <h2
            id="language-pref-heading"
            className="font-display text-lg font-bold text-[#0F2744]"
          >
            {t.accessibility.languageTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = language === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  const nextLang = opt.code as SupportedLanguage;
                  setLanguage(nextLang);
                  notify(
                    nextLang === "hi"
                      ? `भाषा ${opt.nativeLabel} में बदल दी गई।`
                      : nextLang === "bn"
                      ? `ভাষা ${opt.nativeLabel}-তে পরিবর্তিত হয়েছে।`
                      : `Language switched to ${opt.label}.`,
                    "info"
                  );
                }}
                aria-pressed={active}
                className={`min-h-[54px] flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left transition-colors cursor-pointer ${
                  active
                    ? "border-[#1D4ED8] bg-[#EFF6FF] text-[#0F2744]"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
                }`}
              >
                <div>
                  <span className="block text-base font-bold">{opt.nativeLabel}</span>
                  <span className="block text-xs text-slate-600">{opt.label}</span>
                </div>
                {active && (
                  <CheckCircle2 className="h-5 w-5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Plain-Language Citizen Quick Shortcuts */}
      <section
        aria-labelledby="quick-shortcuts-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <h2
          id="quick-shortcuts-heading"
          className="font-display text-lg font-bold text-[#0F2744]"
        >
          {t.accessibility.quickPathsTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {[
            {
              href: "/eligibility",
              title: "1. Check My Scheme Eligibility",
              desc: "Answer simple questions to find government benefits that match your household.",
              icon: Sparkles,
            },
            {
              href: "/assistant",
              title: "2. Talk to Voice AI Assistant",
              desc: "Speak your question in English, Hindi, or Bengali and listen to spoken guidance.",
              icon: Mic,
            },
            {
              href: "/schemes",
              title: "3. Browse All Government Schemes",
              desc: "Search scholarships, pensions, health cards, and farmer assistance.",
              icon: Search,
            },
            {
              href: "/documents",
              title: "4. Prepare Required Documents",
              desc: "See where each certificate is issued and check off items step by step.",
              icon: FileCheck2,
            },
            {
              href: "/services",
              title: "5. Find Nearby BSK / CSC Help Centre",
              desc: "Locate verified citizen facilitation centres for in-person form assistance.",
              icon: Building2,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-start justify-between gap-4 rounded-xl border-2 border-slate-200 bg-slate-50/70 p-4 hover:border-[#1D4ED8] hover:bg-[#F5F9FF] transition-colors"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-base font-bold text-[#0F2744]">{item.title}</p>
                    <p className="text-sm text-slate-600 mt-0.5">{item.desc}</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-[#1D4ED8] shrink-0 mt-1" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* WCAG & Inclusive Standards Reference */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-[#0F2744]">
          Accessibility Standards & Commitments
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>WCAG AA Contrast:</strong> Text and interactive elements maintain accessible contrast ratios without relying on color alone to signal status.
          </li>
          <li>
            <strong>Keyboard &amp; Screen-Reader Support:</strong> Skip-to-main-content navigation, visible focus outlines, ARIA labels on voice/language controls, and native form semantics.
          </li>
          <li>
            <strong>Motion Sensitivity:</strong> Respects system <code>prefers-reduced-motion</code> as well as Simplified Mode animation reduction.
          </li>
          <li>
            <strong>Multilingual Interface &amp; Voice Assistance:</strong> Core navigation, voice assistant speech-to-text/text-to-speech, and guidance support English, Hindi, and Bengali.
          </li>
        </ul>
        <p>
          Encounter an accessibility barrier? Please report it via{" "}
          <Link href="/support" className="font-semibold text-[#1D4ED8] hover:underline">
            Feedback &amp; Support
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
