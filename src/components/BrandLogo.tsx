"use client";

import React from "react";
import Image from "next/image";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  priority?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: {
    img: "h-8 w-8",
    wordmark: "text-base",
    tagline: "text-[9px]",
  },
  md: {
    img: "h-10 w-10",
    wordmark: "text-lg",
    tagline: "text-[10px]",
  },
  lg: {
    img: "h-12 w-12",
    wordmark: "text-xl",
    tagline: "text-[11px]",
  },
} as const;

export function BrandLogo({
  size = "md",
  showTagline = false,
  priority = true,
  className = "",
}: BrandLogoProps) {
  const cfg = SIZE_CLASSES[size];

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <Image
        src="/images/govtconnect-emblem.png"
        alt="GovtConnect"
        width={48}
        height={48}
        priority={priority}
        className={`${cfg.img} rounded-full object-contain shrink-0`}
      />
      <span className="inline-flex flex-col leading-none">
        <span
          className={`font-display ${cfg.wordmark} font-bold tracking-tight`}
        >
          <span className="text-[#0F2744]">Govt</span>
          <span className="text-[#F97316]">Connect</span>
        </span>
        {showTagline && (
          <span
            className={`${cfg.tagline} mt-0.5 font-medium italic tracking-wide text-slate-500`}
          >
            — Empowering Citizens —
          </span>
        )}
      </span>
    </span>
  );
}
