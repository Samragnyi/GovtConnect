"use client";

import React from "react";
import { useTranslation } from "@/lib/useTranslation";

export function SkipLink() {
  const { translate } = useTranslation();
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0F2744] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
    >
      {translate("accessibility.skipToContent")}
    </a>
  );
}
