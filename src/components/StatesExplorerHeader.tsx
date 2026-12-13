"use client";

import React from "react";
import { useApp } from "@/components/AppProvider";

export function StatesExplorerHeader() {
  const { ui } = useApp();

  return (
    <header className="space-y-2">
      <p className="text-xs text-slate-600">
        {ui.schemes.statesKickerBanner}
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
