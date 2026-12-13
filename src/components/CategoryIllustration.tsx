"use client";

import React from "react";
import { useApp } from "@/components/AppProvider";

/**
 * Bespoke clean civic vector illustrations for every category landing page.
 * Keeps crisp GovtConnect palette (#0F2744 navy, #1D4ED8 cobalt, #DBEAFE tint)
 * with domain-distinct motifs and zero external image failure risk.
 */
export function CategoryIllustration({
  illustrationKey,
  title,
  className = "w-full h-44 sm:h-48",
}: {
  illustrationKey: string;
  title: string;
  className?: string;
}) {
  const { translate } = useApp();
  const key = (illustrationKey || "civic").toLowerCase();

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-blue-100 bg-[#F5F9FF] flex items-center justify-center p-4 ${className}`}
      role="img"
      aria-label={translate("categories.illustrationAlt", { title })}
    >
      <svg
        viewBox="0 0 320 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full max-w-[300px]"
      >
        {/* Shared soft architectural backdrop */}
        <rect x="16" y="16" width="288" height="148" rx="14" fill="#FFFFFF" stroke="#DBEAFE" strokeWidth="1.5" />
        <circle cx="272" cy="42" r="24" fill="#EFF6FF" />
        <circle cx="48" cy="136" r="20" fill="#EFF6FF" />
        <line x1="28" y1="142" x2="292" y2="142" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />

        {key === "students" && (
          <g>
            {/* Graduation cap + books + scholarship document */}
            <rect x="64" y="96" width="74" height="46" rx="6" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <line x1="76" y1="112" x2="126" y2="112" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" />
            <line x1="76" y1="124" x2="114" y2="124" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
            <polygon points="160,36 232,62 160,88 88,62" fill="#0F2744" />
            <path d="M116 74V102C116 112 136 120 160 120C184 120 204 112 204 102V74" fill="#1D4ED8" opacity="0.9" />
            <line x1="226" y1="64" x2="226" y2="100" stroke="#0F2744" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="226" cy="104" r="4.5" fill="#F59E0B" />
            <rect x="182" y="94" width="76" height="48" rx="7" fill="#FFFFFF" stroke="#0F2744" strokeWidth="1.6" />
            <circle cx="198" cy="112" r="6" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
            <line x1="212" y1="110" x2="244" y2="110" stroke="#0F2744" strokeWidth="2" strokeLinecap="round" />
            <line x1="194" y1="126" x2="242" y2="126" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}

        {key === "women" && (
          <g>
            {/* Stylized empowering woman silhouette + DBT passbook + education crest */}
            <circle cx="110" cy="60" r="18" fill="#DBEAFE" stroke="#0F2744" strokeWidth="2" />
            <path d="M78 142C78 110 92 94 110 94C128 94 142 110 142 142" fill="#1D4ED8" />
            <circle cx="110" cy="56" r="10" fill="#0F2744" />
            <rect x="158" y="48" width="104" height="72" rx="9" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <circle cx="182" cy="76" r="11" fill="#FFFFFF" stroke="#059669" strokeWidth="1.8" />
            <path d="M177 76L181 80L188 72" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="202" y1="71" x2="246" y2="71" stroke="#0F2744" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="202" y1="82" x2="236" y2="82" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="172" y="96" width="76" height="12" rx="4" fill="#DBEAFE" />
          </g>
        )}

        {key === "men" && (
          <g>
            {/* Citizen figure + briefcase/skill badge + upward progress bar */}
            <circle cx="96" cy="58" r="17" fill="#DBEAFE" stroke="#0F2744" strokeWidth="2" />
            <path d="M68 142C68 110 80 94 96 94C112 94 124 110 124 142" fill="#0F2744" />
            <rect x="148" y="54" width="112" height="72" rx="8" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <rect x="164" y="100" width="14" height="18" rx="2" fill="#93C5FD" />
            <rect x="186" y="88" width="14" height="30" rx="2" fill="#3B82F6" />
            <rect x="208" y="74" width="14" height="44" rx="2" fill="#1D4ED8" />
            <rect x="230" y="66" width="14" height="52" rx="2" fill="#0F2744" />
          </g>
        )}

        {key === "seniors" && (
          <g>
            {/* Senior figure + heart/shield + pension card */}
            <circle cx="104" cy="58" r="17" fill="#F1F5F9" stroke="#0F2744" strokeWidth="2" />
            <path d="M74 142C74 110 86 94 104 94C122 94 134 110 134 142" fill="#1D4ED8" />
            <line x1="138" y1="106" x2="146" y2="142" stroke="#0F2744" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M138 106C138 100 146 100 146 106" stroke="#0F2744" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M214 48L254 64V94C254 116 236 130 214 136C192 130 174 116 174 94V64L214 48Z" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <path d="M214 78C210 73 201 75 201 82C201 90 214 98 214 98C214 98 227 90 227 82C227 75 218 73 214 78Z" fill="#059669" />
          </g>
        )}

        {key === "farmers" && (
          <g>
            {/* Sun, green crops, tractor/field rows & DBT badge */}
            <circle cx="242" cy="52" r="14" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" />
            <path d="M44 142C72 114 118 112 162 126C202 138 240 120 276 112V142H44Z" fill="#ECFDF5" stroke="#059669" strokeWidth="1.8" />
            <path d="M98 118V72" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M98 96C84 90 80 78 96 76" fill="#A7F3D0" stroke="#059669" strokeWidth="1.6" />
            <path d="M98 86C112 80 116 68 100 66" fill="#6EE7B7" stroke="#059669" strokeWidth="1.6" />
            <rect x="148" y="54" width="76" height="48" rx="7" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <line x1="162" y1="72" x2="210" y2="72" stroke="#0F2744" strokeWidth="2" strokeLinecap="round" />
            <line x1="162" y1="84" x2="196" y2="84" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {key === "youth" && (
          <g>
            {/* Briefcase + upward launch trajectory + certificate */}
            <rect x="70" y="76" width="84" height="58" rx="8" fill="#EFF6FF" stroke="#0F2744" strokeWidth="1.8" />
            <path d="M96 76V64C96 60 99 58 103 58H121C125 58 128 60 128 64V76" stroke="#0F2744" strokeWidth="2" />
            <line x1="70" y1="98" x2="154" y2="98" stroke="#1D4ED8" strokeWidth="1.8" />
            <rect x="106" y="93" width="12" height="10" rx="2" fill="#1D4ED8" />
            <path d="M180 120L210 90L226 104L258 64" stroke="#1D4ED8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M242 64H258V80" stroke="#1D4ED8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {key === "healthcare" && (
          <g>
            {/* Hospital cross card + heartbeat line */}
            <rect x="64" y="48" width="112" height="84" rx="10" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <rect x="112" y="64" width="16" height="44" rx="3" fill="#059669" />
            <rect x="98" y="78" width="44" height="16" rx="3" fill="#059669" />
            <rect x="190" y="66" width="76" height="58" rx="8" fill="#FFFFFF" stroke="#0F2744" strokeWidth="1.6" />
            <path d="M198 96H210L218 80L228 110L236 92L244 96H258" stroke="#1D4ED8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {key === "disability" && (
          <g>
            {/* Inclusive UDID Smart Card + Accessibility Crest */}
            <circle cx="110" cy="92" r="36" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
            <circle cx="110" cy="70" r="7" fill="#0F2744" />
            <path d="M108 82V100H126L134 118" stroke="#0F2744" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M94 96C94 108 102 116 112 116C118 116 123 113 126 109" stroke="#1D4ED8" strokeWidth="2.6" strokeLinecap="round" />
            <rect x="168" y="58" width="96" height="64" rx="8" fill="#FFFFFF" stroke="#0F2744" strokeWidth="1.8" />
            <rect x="180" y="70" width="28" height="22" rx="4" fill="#DBEAFE" />
            <line x1="216" y1="75" x2="250" y2="75" stroke="#0F2744" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="216" y1="86" x2="244" y2="86" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="180" y1="106" x2="250" y2="106" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {key === "children" && (
          <g>
            {/* Family group + protective roof arch */}
            <path d="M64 82L160 36L256 82" stroke="#1D4ED8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="114" cy="84" r="12" fill="#DBEAFE" stroke="#0F2744" strokeWidth="1.8" />
            <path d="M94 142C94 118 102 104 114 104C126 104 134 118 134 142" fill="#0F2744" />
            <circle cx="160" cy="96" r="10" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <path d="M144 142C144 124 150 112 160 112C170 112 176 124 176 142" fill="#1D4ED8" />
            <circle cx="206" cy="84" r="12" fill="#DBEAFE" stroke="#0F2744" strokeWidth="1.8" />
            <path d="M186 142C186 118 194 104 206 104C218 104 226 118 226 142" fill="#0F2744" />
          </g>
        )}

        {key === "housing" && (
          <g>
            {/* Home blueprint + pucca home */}
            <path d="M64 88L128 42L192 88V142H64V88Z" fill="#EFF6FF" stroke="#0F2744" strokeWidth="2" strokeLinejoin="round" />
            <rect x="114" y="102" width="28" height="40" rx="3" fill="#1D4ED8" />
            <rect x="80" y="96" width="20" height="20" rx="2" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.6" />
            <rect x="206" y="64" width="60" height="78" rx="6" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.8" />
            <line x1="218" y1="84" x2="254" y2="84" stroke="#0F2744" strokeWidth="2" strokeLinecap="round" />
            <line x1="218" y1="98" x2="246" y2="98" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="218" y1="112" x2="252" y2="112" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {key === "entrepreneurs" && (
          <g>
            {/* Shopfront awning + coin / credit card */}
            <rect x="66" y="68" width="112" height="74" rx="6" fill="#EFF6FF" stroke="#0F2744" strokeWidth="1.8" />
            <path d="M58 68L68 48H176L186 68H58Z" fill="#1D4ED8" />
            <rect x="86" y="96" width="38" height="46" rx="3" fill="#FFFFFF" stroke="#0F2744" strokeWidth="1.6" />
            <rect x="136" y="88" width="28" height="24" rx="3" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
            <circle cx="232" cy="94" r="28" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
            <text x="232" y="102" textAnchor="middle" fill="#92400E" fontSize="22" fontWeight="700">₹</text>
          </g>
        )}

        {key === "ews" && (
          <g>
            {/* Direct wallet/ledger + verified income shield */}
            <rect x="64" y="62" width="118" height="72" rx="10" fill="#0F2744" />
            <rect x="132" y="86" width="56" height="24" rx="5" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="146" cy="98" r="4" fill="#FFFFFF" />
            <rect x="200" y="50" width="66" height="84" rx="8" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <circle cx="233" cy="78" r="14" fill="#DCFCE7" stroke="#059669" strokeWidth="1.6" />
            <path d="M227 78L231 82L240 73" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="214" y1="106" x2="252" y2="106" stroke="#0F2744" strokeWidth="2" strokeLinecap="round" />
            <line x1="214" y1="118" x2="244" y2="118" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}

        {key === "skills" && (
          <g>
            {/* Cogwheel + digital training terminal */}
            <rect x="64" y="52" width="114" height="76" rx="8" fill="#EFF6FF" stroke="#0F2744" strokeWidth="1.8" />
            <rect x="76" y="64" width="90" height="44" rx="4" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.5" />
            <path d="M96 86L108 96L134 74" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="228" cy="92" r="28" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2" />
            <circle cx="228" cy="92" r="11" fill="#FFFFFF" stroke="#0F2744" strokeWidth="2" />
          </g>
        )}

        {key === "welfare" && (
          <g>
            {/* Civic shield + supportive hands + DBT card */}
            <path d="M116 44L164 62V96C164 120 142 134 116 140C90 134 68 120 68 96V62L116 44Z" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
            <path d="M104 92L113 101L132 80" stroke="#059669" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="182" y="64" width="84" height="60" rx="8" fill="#FFFFFF" stroke="#0F2744" strokeWidth="1.8" />
            <line x1="196" y1="84" x2="250" y2="84" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="196" y1="98" x2="238" y2="98" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="196" y1="110" x2="246" y2="110" stroke="#94A3B8" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}

        {key === "rural" && (
          <g>
            {/* Village Panchayat building + trees + rising sun */}
            <circle cx="242" cy="52" r="14" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" />
            <path d="M74 90L132 52L190 90V142H74V90Z" fill="#EFF6FF" stroke="#0F2744" strokeWidth="1.8" strokeLinejoin="round" />
            <rect x="120" y="106" width="24" height="36" rx="2" fill="#1D4ED8" />
            <rect x="92" y="96" width="16" height="16" rx="2" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.5" />
            <rect x="156" y="96" width="16" height="16" rx="2" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.5" />
            <circle cx="238" cy="108" r="20" fill="#DCFCE7" stroke="#059669" strokeWidth="1.8" />
            <line x1="238" y1="114" x2="238" y2="142" stroke="#0F2744" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {![
          "students",
          "women",
          "men",
          "seniors",
          "farmers",
          "youth",
          "healthcare",
          "disability",
          "children",
          "housing",
          "entrepreneurs",
          "ews",
          "skills",
          "welfare",
          "rural",
        ].includes(key) && (
          <g>
            {/* Generic civic pillar portal illustration for admin-added categories */}
            <path d="M70 72L160 40L250 72H70Z" fill="#0F2744" />
            <rect x="82" y="76" width="22" height="58" rx="3" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
            <rect x="126" y="76" width="22" height="58" rx="3" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
            <rect x="172" y="76" width="22" height="58" rx="3" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
            <rect x="216" y="76" width="22" height="58" rx="3" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
            <rect x="64" y="134" width="192" height="10" rx="3" fill="#1D4ED8" />
          </g>
        )}
      </svg>
    </div>
  );
}
