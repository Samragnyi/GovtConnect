"use client";

import React from "react";
import { useApp } from "@/components/AppProvider";

export function DocumentAssistantHeader() {
  const { ui } = useApp();

  return (
    <header className="space-y-2">
      <p className="text-xs text-slate-600">
        {ui.services.documentsKickerBanner}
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
