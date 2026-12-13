"use client";

import React from "react";
import { useApp } from "@/components/AppProvider";

export function SchemesPageHeader() {
  const { ui } = useApp();
  return (
    <div className="mb-6">
      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]">
        {ui.schemes.explorerTitle}
      </h1>
      <p className="mt-1.5 text-sm text-slate-600 max-w-3xl leading-relaxed">
        {ui.schemes.explorerSubtitle}
      </p>
    </div>
  );
}
