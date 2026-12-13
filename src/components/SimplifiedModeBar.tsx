"use client";

import React from "react";
import Link from "next/link";
import { Accessibility, CheckCircle2, Eye, Mic, Search, Sparkles } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export function SimplifiedModeBar() {
  const { simplifiedMode, setSimplifiedMode, t, ui } = useApp();

  if (!simplifiedMode) return null;

  return (
    <section
      aria-label={ui.accessibility.simplifiedNavBarLabel}
      className="border-b-2 border-[#0F2744] bg-[#EFF6FF] text-[#0F2744]"
    >
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-sm font-bold">
          <CheckCircle2 className="h-5 w-5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
          <span>{t.accessibility.activeBanner}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/eligibility"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border-2 border-[#0F2744] bg-white px-3.5 py-2 text-sm font-bold text-[#0F2744] hover:bg-slate-50"
          >
            <Sparkles className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>{t.hero.primaryCta}</span>
          </Link>
          <Link
            href="/schemes"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border-2 border-[#0F2744] bg-white px-3.5 py-2 text-sm font-bold text-[#0F2744] hover:bg-slate-50"
          >
            <Search className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>{t.nav.exploreSchemes}</span>
          </Link>
          <Link
            href="/assistant"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border-2 border-[#0F2744] bg-white px-3.5 py-2 text-sm font-bold text-[#0F2744] hover:bg-slate-50"
          >
            <Mic className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>{t.nav.assistant}</span>
          </Link>
          <Link
            href="/accessibility"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border-2 border-[#0F2744] bg-white px-3.5 py-2 text-sm font-bold text-[#0F2744] hover:bg-slate-50"
          >
            <Accessibility className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>{t.nav.accessibility}</span>
          </Link>
          <button
            type="button"
            onClick={() => setSimplifiedMode(false)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>{t.accessibility.disableSimplified}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
