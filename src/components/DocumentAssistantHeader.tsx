"use client";

import React from "react";
import { useApp } from "@/components/AppProvider";

export function DocumentAssistantHeader() {
  const { language, ui } = useApp();
  const isHi = language === "hi";

  return (
    <header className="space-y-2">
      <p className="text-xs text-slate-600">
        {language === "hi"
          ? "दस्तावेज तैयारी · जारीकर्ता प्राधिकरण · 7-चरणीय मार्गदर्शिका · आवेदन संदर्भ भंडारण"
          : language === "bn"
          ? "নথি প্রস্তুতি · ইস্যুকারী কর্তৃপক্ষ · ৭-ধাপের নির্দেশিকা · আবেদন রেফারেন্স সংরক্ষণ"
          : "Document Readiness · Issuing Authorities · 7-Stage Walkthrough · Application Reference Storage"}
      </p>
      <h1 className="font-display text-3xl font-bold text-[#0F2744] text-balance">
        {ui.services.documentsTitle}
      </h1>
      <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
        {ui.services.documentsSubtitle}
      </p>
    </header>
  );
}
