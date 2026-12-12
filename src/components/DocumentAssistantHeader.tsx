"use client";

import React from "react";
import { useApp } from "@/components/AppProvider";

export function DocumentAssistantHeader() {
  const { language, ui } = useApp();
  const isHi = language === "hi";

  return (
    <header className="space-y-2">
      <p className="text-xs text-slate-600">
        {isHi
          ? "दस्तावेज तैयारी · जारीकर्ता प्राधिकरण · 7-चरणीय मार्गदर्शिका · आवेदन संदर्भ भंडारण"
          : "Document Readiness · Issuing Authorities · 7-Stage Walkthrough · Application Reference Storage"}
      </p>
      <h1 className="font-display text-3xl font-bold text-[#0F2744] text-balance">
        {ui.documents.title}
      </h1>
      <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
        {ui.documents.subtitle}
      </p>
    </header>
  );
}
