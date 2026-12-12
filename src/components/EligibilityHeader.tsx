"use client";

import React from "react";
import { useApp } from "@/components/AppProvider";

export function EligibilityHeader() {
  const { language, ui } = useApp();
  const isHi = language === "hi";

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-[#0F2744]">
        {ui.eligibility.title}
      </h1>
      <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
        {ui.eligibility.subtitle}
      </p>
    </div>
  );
}
