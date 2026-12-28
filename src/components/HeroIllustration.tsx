"use client";

import React, { useState } from "react";
import Image from "next/image";
import heroCitizenImg from "@/assets/images/hero_citizen_benefits_1796748441287.jpg";
import heroCitizenDarkImg from "@/assets/images/hero_citizen_benefits_dark_v2.jpg";
import { useApp } from "@/components/AppProvider";

export function HeroIllustration() {
  const { ui } = useApp();
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex h-full min-h-[300px] w-full flex-col items-center justify-center rounded-2xl border border-slate-200 bg-[#EFF6FF] p-6">
        <svg
          viewBox="0 0 360 220"
          className="w-full max-w-sm h-auto"
          role="img"
          aria-label={ui.homepage.heroFallbackIllustrationLabel}
        >
          <rect x="20" y="30" width="110" height="150" rx="12" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
          <circle cx="75" cy="70" r="18" fill="#DBEAFE" />
          <path d="M48 118 C48 98, 102 98, 102 118" fill="#93C5FD" />
          <rect x="38" y="132" width="74" height="8" rx="4" fill="#1D4ED8" />
          <rect x="44" y="148" width="62" height="6" rx="3" fill="#CBD5E1" />
          <path d="M138 105 L176 105" stroke="#1D4ED8" strokeWidth="2" strokeDasharray="4 4" />
          <rect x="184" y="36" width="156" height="44" rx="10" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
          <rect x="202" y="50" width="96" height="8" rx="4" fill="#0F2744" />
          <rect x="202" y="64" width="68" height="5" rx="2.5" fill="#64748B" />
          <rect x="184" y="92" width="156" height="44" rx="10" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
          <rect x="202" y="106" width="110" height="8" rx="4" fill="#0F2744" />
          <rect x="202" y="120" width="76" height="5" rx="2.5" fill="#64748B" />
          <rect x="184" y="148" width="156" height="44" rx="10" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
          <rect x="202" y="162" width="88" height="8" rx="4" fill="#0F2744" />
          <rect x="202" y="176" width="94" height="5" rx="2.5" fill="#64748B" />
        </svg>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#EFF6FF] dark:border-[#24334d] dark:bg-[#1a283d] lg:h-full">
      <Image
        src={heroCitizenImg}
        alt={ui.homepage.heroImageAlt}
        priority
        onError={() => setFailed(true)}
        className="h-full w-full object-cover aspect-[4/3] block dark:hidden"
      />
      <Image
        src={heroCitizenDarkImg}
        alt={ui.homepage.heroImageAlt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover aspect-[4/3] hidden dark:block"
      />
    </div>
  );
}
