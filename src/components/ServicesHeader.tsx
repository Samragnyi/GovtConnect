"use client";

import React from "react";
import { useApp } from "@/components/AppProvider";

export function ServicesHeader() {
  const { language, ui } = useApp();
  const isHi = language === "hi";

  return (
    <header className="space-y-2">
      <p className="text-xs text-slate-600">
        {isHi
          ? "वैधानिक नागरिक सेवाएं · 13 श्रेणियां · नजदीकी सत्यापित सुविधा केंद्र"
          : language === "bn"
          ? "বিধিবদ্ধ নাগরিক পরিষেবা · ১৩টি বিভাগ · নিকটস্থ যাচাইকৃত কেন্দ্র"
          : "Statutory Public Services · 13 Categories · Nearest Verified Facilities"}
      </p>
      <h1 className="font-display text-3xl font-bold text-[#0F2744] text-balance">
        {ui.services.title}
      </h1>
      <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
        {ui.services.subtitle}
      </p>
    </header>
  );
}
