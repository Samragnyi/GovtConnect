"use client";

import React from "react";
import { useApp } from "@/components/AppProvider";

export function StatesExplorerHeader() {
  const { language, ui } = useApp();
  const isHi = language === "hi";

  return (
    <header className="space-y-2">
      <p className="text-xs text-slate-600">
        {isHi
          ? "स्थान-आधारित लाभ खोज · 28 राज्य एवं 8 केंद्र शासित प्रदेश · मानचित्र व सूची दृश्य"
          : language === "bn"
          ? "এলাকাভিত্তিক সুবিধা অনুসন্ধান · ২৮টি রাজ্য ও ৮টি কেন্দ্রশাসিত অঞ্চল · মানচিত্র ও তালিকা"
          : "Location-Based Benefits Discovery · 28 States & 8 Union Territories · Map & List Views"}
      </p>
      <h1 className="font-display text-3xl font-bold text-[#0F2744] text-balance">
        {ui.schemes.statesTitle}
      </h1>
      <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
        {ui.schemes.statesSubtitle}
      </p>
    </header>
  );
}
