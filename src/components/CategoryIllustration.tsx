"use client";

import React, { useState } from "react";
import Image, { type StaticImageData } from "next/image";
import { useApp } from "@/components/AppProvider";

import catStudentsImg from "@/assets/images/cat_students_education_1797265206489.jpg";
import catWomenImg from "@/assets/images/cat_women_welfare_1797265206435.jpg";
import catMenImg from "@/assets/images/cat_men_welfare_1797269839431.jpg";
import catSeniorsImg from "@/assets/images/cat_senior_citizens_1797265208866.jpg";
import catFarmersImg from "@/assets/images/cat_farmers_agriculture_1797265206294.jpg";
import catYouthImg from "@/assets/images/cat_youth_employment_1797265209815.jpg";
import catHealthcareImg from "@/assets/images/cat_healthcare_medical_1797265208247.jpg";
import catDisabilityImg from "@/assets/images/cat_disability_support_1797269837735.jpg";
import catChildrenImg from "@/assets/images/cat_children_families_1797269837690.jpg";
import catHousingImg from "@/assets/images/cat_housing_urban_1797269838799.jpg";
import catEntrepreneursImg from "@/assets/images/cat_entrepreneurs_msme_1797269838057.jpg";
import catRuralImg from "@/assets/images/cat_rural_development_1797269839161.jpg";
import heroCitizenImg from "@/assets/images/hero_citizen_benefits_1796748441287.jpg";

const CATEGORY_PHOTO_MAP: Record<string, StaticImageData> = {
  students: catStudentsImg,
  women: catWomenImg,
  men: catMenImg,
  seniors: catSeniorsImg,
  farmers: catFarmersImg,
  youth: catYouthImg,
  skills: catYouthImg,
  healthcare: catHealthcareImg,
  disability: catDisabilityImg,
  children: catChildrenImg,
  housing: catHousingImg,
  entrepreneurs: catEntrepreneursImg,
  rural: catRuralImg,
  ews: heroCitizenImg,
  welfare: heroCitizenImg,
  civic: heroCitizenImg,
};

/**
 * Category-specific editorial visuals for the right corner of category landing heroes.
 * Uses generated editorial illustrations for flagship categories with matching
 * 4:3 Indian civic vector scenes for remaining categories and automatic fallback.
 */
export function CategoryIllustration({
  illustrationKey,
  title,
  className = "w-full",
}: {
  illustrationKey: string;
  title: string;
  className?: string;
}) {
  const { translate } = useApp();
  const key = (illustrationKey || "civic").toLowerCase().trim();
  const [failedKey, setFailedKey] = useState<string | null>(null);

  const altLabel = translate("categories.illustrationAlt", { title });
  const photoAsset = CATEGORY_PHOTO_MAP[key];
  const showPhoto = Boolean(photoAsset) && failedKey !== key;

  if (showPhoto && photoAsset) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-[#EFF6FF] shadow-xs ${className}`}
      >
        <Image
          src={photoAsset}
          alt={altLabel}
          priority
          sizes="(max-width: 1024px) 100vw, 460px"
          onError={() => setFailedKey(key)}
          className="block h-full w-full object-cover aspect-[4/3]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-[#EFF6FF] shadow-xs ${className}`}
      role="img"
      aria-label={altLabel}
    >
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block w-full h-auto aspect-[4/3]"
      >
        <defs>
          <linearGradient id={`bg-${key}`} x1="0" y1="0" x2="0" y2="300" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#E1EEFF" />
          </linearGradient>
        </defs>

        {/* Soft sky & architectural horizon backdrop matching editorial series */}
        <rect width="400" height="300" fill={`url(#bg-${key})`} />
        <ellipse cx="332" cy="54" rx="46" ry="46" fill="#DBEAFE" opacity="0.65" />
        <path d="M0 248 H400 V300 H0 Z" fill="#D5E7D9" opacity="0.45" />
        <line x1="24" y1="248" x2="376" y2="248" stroke="#0F2744" strokeWidth="2" strokeLinecap="round" />

        {/* Subtle botanical silhouettes */}
        <path d="M36 248 C34 226, 22 214, 24 202 C36 206, 44 222, 42 248 Z" fill="#9BC4AA" stroke="#0F2744" strokeWidth="1.5" />
        <path d="M362 248 C364 228, 376 218, 374 205 C362 210, 356 226, 356 248 Z" fill="#9BC4AA" stroke="#0F2744" strokeWidth="1.5" />

        {key === "men" && (
          <g>
            {/* Civic pathway & career growth monument */}
            <rect x="190" y="72" width="160" height="148" rx="14" fill="#FFFFFF" stroke="#0F2744" strokeWidth="2" />
            <rect x="208" y="90" width="124" height="16" rx="4" fill="#EFF6FF" />
            <rect x="216" y="168" width="20" height="36" rx="3" fill="#93C5FD" stroke="#0F2744" strokeWidth="1.5" />
            <rect x="244" y="148" width="20" height="56" rx="3" fill="#3B82F6" stroke="#0F2744" strokeWidth="1.5" />
            <rect x="272" y="128" width="20" height="76" rx="3" fill="#1D4ED8" stroke="#0F2744" strokeWidth="1.5" />
            <rect x="300" y="112" width="20" height="92" rx="3" fill="#0F2744" />
            <path d="M214 148 L248 128 L278 112 L316 92" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
            <circle cx="316" cy="92" r="5" fill="#059669" stroke="#0F2744" strokeWidth="1.5" />
            {/* Citizen man in smart kurta & vest holding folder */}
            <circle cx="116" cy="96" r="20" fill="#D99873" stroke="#0F2744" strokeWidth="2" />
            <path d="M98 90 C100 72, 134 72, 136 90 C128 83, 108 82, 98 90 Z" fill="#0F2744" />
            <path d="M84 248 L88 182 L144 182 L148 248 Z" fill="#0F2744" />
            <path d="M82 132 C82 120, 96 116, 116 116 C136 116, 150 120, 150 132 L156 186 L76 186 Z" fill="#C97851" stroke="#0F2744" strokeWidth="2" />
            <rect x="132" y="146" width="38" height="30" rx="5" fill="#1D4ED8" stroke="#0F2744" strokeWidth="2" />
            <path d="M144 146 V139 H158 V146" stroke="#0F2744" strokeWidth="2" />
            <circle cx="164" cy="70" r="16" fill="#DCFCE7" stroke="#059669" strokeWidth="2" />
            <path d="M157 70 L162 75 L172 64" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {key === "disability" && (
          <g>
            {/* Accessible ramp & civic support center */}
            <path d="M218 82 H346 V248 H218 Z" fill="#FFFFFF" stroke="#0F2744" strokeWidth="2" />
            <rect x="234" y="102" width="112" height="58" rx="8" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <rect x="246" y="114" width="32" height="28" rx="4" fill="#DBEAFE" stroke="#0F2744" strokeWidth="1.5" />
            <line x1="290" y1="122" x2="334" y2="122" stroke="#0F2744" strokeWidth="3" strokeLinecap="round" />
            <line x1="290" y1="134" x2="324" y2="134" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="322" cy="148" r="11" fill="#DCFCE7" stroke="#059669" strokeWidth="1.8" />
            <path d="M317 148 L321 152 L328 144" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
            {/* Accessible ramp incline */}
            <path d="M156 248 L218 206 V248 Z" fill="#DBEAFE" stroke="#0F2744" strokeWidth="2" />
            <rect x="238" y="178" width="76" height="70" rx="4" fill="#1D4ED8" stroke="#0F2744" strokeWidth="2" />
            {/* Citizen using wheelchair with verified pass */}
            <circle cx="114" cy="112" r="17" fill="#D99873" stroke="#0F2744" strokeWidth="2" />
            <path d="M98 106 C100 91, 130 91, 132 106 Z" fill="#0F2744" />
            <path d="M94 134 C96 128, 132 128, 134 142 L134 184 H158 L164 220" stroke="#1D4ED8" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="114" cy="206" r="32" fill="#EFF6FF" stroke="#0F2744" strokeWidth="4" />
            <circle cx="114" cy="206" r="18" fill="none" stroke="#1D4ED8" strokeWidth="2" />
            <circle cx="114" cy="206" r="5" fill="#0F2744" />
            <circle cx="164" cy="234" r="10" fill="#FFFFFF" stroke="#0F2744" strokeWidth="3" />
          </g>
        )}

        {key === "children" && (
          <g>
            {/* Warm family home & protective education umbrella/roof */}
            <path d="M72 106 L200 40 L328 106" stroke="#1D4ED8" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M88 112 L200 54 L312 112" stroke="#0F2744" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            {/* Verified family shield */}
            <circle cx="200" cy="86" r="16" fill="#DCFCE7" stroke="#059669" strokeWidth="2" />
            <path d="M193 86 L198 91 L208 80" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Father */}
            <circle cx="132" cy="126" r="17" fill="#D99873" stroke="#0F2744" strokeWidth="2" />
            <path d="M116 120 C118 104, 146 104, 148 120 Z" fill="#0F2744" />
            <path d="M108 148 C108 138, 156 138, 156 148 L158 248 H106 Z" fill="#1D4ED8" stroke="#0F2744" strokeWidth="2" />
            {/* Mother in saree */}
            <circle cx="268" cy="128" r="17" fill="#D99873" stroke="#0F2744" strokeWidth="2" />
            <path d="M252 122 C254 106, 282 106, 284 122 Z" fill="#0F2744" />
            <path d="M244 150 C244 140, 292 140, 292 150 L296 248 H240 Z" fill="#C97851" stroke="#0F2744" strokeWidth="2" />
            <path d="M248 150 L288 210" stroke="#0F2744" strokeWidth="2" />
            {/* Child smiling holding notebook */}
            <circle cx="200" cy="158" r="15" fill="#D99873" stroke="#0F2744" strokeWidth="2" />
            <path d="M186 154 C188 140, 212 140, 214 154 Z" fill="#0F2744" />
            <path d="M180 176 H220 L224 248 H176 Z" fill="#86BF99" stroke="#0F2744" strokeWidth="2" />
            <rect x="184" y="188" width="32" height="22" rx="3" fill="#FFFFFF" stroke="#0F2744" strokeWidth="1.8" />
          </g>
        )}

        {key === "housing" && (
          <g>
            {/* Pucca modern civic house + keys + blueprint card */}
            <path d="M68 142 L170 68 L272 142 V248 H68 V142 Z" fill="#FFFFFF" stroke="#0F2744" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M54 146 L170 60 L286 146" stroke="#1D4ED8" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M54 146 L170 60 L286 146" stroke="#0F2744" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="148" y="174" width="44" height="74" rx="4" fill="#C97851" stroke="#0F2744" strokeWidth="2" />
            <circle cx="182" cy="212" r="3" fill="#FEF3C7" />
            <rect x="92" y="164" width="36" height="36" rx="4" fill="#DBEAFE" stroke="#0F2744" strokeWidth="2" />
            <line x1="110" y1="164" x2="110" y2="200" stroke="#0F2744" strokeWidth="1.6" />
            <rect x="212" y="164" width="36" height="36" rx="4" fill="#DBEAFE" stroke="#0F2744" strokeWidth="2" />
            <line x1="230" y1="164" x2="230" y2="200" stroke="#0F2744" strokeWidth="1.6" />
            {/* Approval card on right */}
            <rect x="262" y="108" width="98" height="122" rx="10" fill="#EFF6FF" stroke="#0F2744" strokeWidth="2" />
            <circle cx="311" cy="142" r="18" fill="#DCFCE7" stroke="#059669" strokeWidth="2" />
            <path d="M303 142 L309 148 L320 136" stroke="#059669" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="280" y1="178" x2="342" y2="178" stroke="#0F2744" strokeWidth="3" strokeLinecap="round" />
            <line x1="280" y1="194" x2="328" y2="194" stroke="#1D4ED8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="280" y1="210" x2="334" y2="210" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}

        {key === "entrepreneurs" && (
          <g>
            {/* MSME workshop/shopfront + entrepreneur + MUDRA credit pass */}
            <rect x="74" y="104" width="166" height="144" rx="8" fill="#FFFFFF" stroke="#0F2744" strokeWidth="2" />
            <path d="M62 104 L76 68 H238 L252 104 Z" fill="#1D4ED8" stroke="#0F2744" strokeWidth="2" />
            <path d="M96 68 L90 104 M130 68 L128 104 M164 68 L166 104 M198 68 L204 104" stroke="#DBEAFE" strokeWidth="2" />
            <rect x="94" y="138" width="54" height="110" rx="4" fill="#EFF6FF" stroke="#0F2744" strokeWidth="2" />
            <rect x="166" y="134" width="56" height="54" rx="5" fill="#DBEAFE" stroke="#0F2744" strokeWidth="2" />
            {/* Entrepreneur woman */}
            <circle cx="294" cy="124" r="18" fill="#D99873" stroke="#0F2744" strokeWidth="2" />
            <path d="M276 118 C278 102, 310 102, 312 118 Z" fill="#0F2744" />
            <path d="M266 148 C266 138, 322 138, 322 148 L328 248 H260 Z" fill="#86BF99" stroke="#0F2744" strokeWidth="2" />
            {/* Business credit coin / growth emblem */}
            <circle cx="322" cy="84" r="24" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.2" />
            <text x="322" y="92" textAnchor="middle" fill="#92400E" fontSize="22" fontWeight="700">₹</text>
          </g>
        )}

        {key === "ews" && (
          <g>
            {/* Direct Benefit Transfer ledger & verified citizen passbook */}
            <rect x="64" y="76" width="168" height="122" rx="14" fill="#0F2744" />
            <rect x="164" y="118" width="76" height="36" rx="8" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="182" cy="136" r="6" fill="#FFFFFF" />
            <line x1="88" y1="106" x2="176" y2="106" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />
            <line x1="88" y1="122" x2="148" y2="122" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="104" cy="164" r="14" fill="#DCFCE7" />
            <path d="M98 164 L102 168 L111 159" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Verified document card */}
            <rect x="234" y="58" width="110" height="156" rx="12" fill="#FFFFFF" stroke="#0F2744" strokeWidth="2" />
            <circle cx="289" cy="102" r="22" fill="#DCFCE7" stroke="#059669" strokeWidth="2" />
            <path d="M279 102 L286 109 L300 94" stroke="#059669" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="256" y1="146" x2="322" y2="146" stroke="#0F2744" strokeWidth="3" strokeLinecap="round" />
            <line x1="256" y1="164" x2="310" y2="164" stroke="#1D4ED8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="256" y1="182" x2="316" y2="182" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}

        {key === "skills" && (
          <g>
            {/* Digital training workstation + gear + certified trainee */}
            <rect x="148" y="64" width="192" height="128" rx="12" fill="#FFFFFF" stroke="#0F2744" strokeWidth="2" />
            <rect x="164" y="80" width="160" height="84" rx="6" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="1.8" />
            <circle cx="212" cy="122" r="24" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2.2" />
            <circle cx="212" cy="122" r="9" fill="#FFFFFF" stroke="#0F2744" strokeWidth="2" />
            <path d="M254 114 L268 128 L296 98" stroke="#059669" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="218" y="192" width="52" height="18" fill="#0F2744" />
            <rect x="196" y="210" width="96" height="8" rx="4" fill="#1D4ED8" />
            {/* Trainee figure */}
            <circle cx="102" cy="112" r="18" fill="#D99873" stroke="#0F2744" strokeWidth="2" />
            <path d="M84 106 C86 90, 118 90, 120 106 Z" fill="#0F2744" />
            <path d="M72 136 C72 126, 132 126, 132 136 L138 248 H66 Z" fill="#1D4ED8" stroke="#0F2744" strokeWidth="2" />
            <rect x="92" y="160" width="46" height="32" rx="4" fill="#FEF3C7" stroke="#0F2744" strokeWidth="2" />
          </g>
        )}

        {key === "rural" && (
          <g>
            {/* Warm rising sun + Gram Panchayat Bhavan + lush trees */}
            <circle cx="310" cy="64" r="22" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
            <path d="M84 134 L178 72 L272 134 V248 H84 V134 Z" fill="#FFFFFF" stroke="#0F2744" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M72 136 L178 64 L284 136" stroke="#C97851" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="158" y="176" width="40" height="72" rx="3" fill="#1D4ED8" stroke="#0F2744" strokeWidth="2" />
            <rect x="106" y="156" width="32" height="32" rx="3" fill="#DBEAFE" stroke="#0F2744" strokeWidth="1.8" />
            <rect x="218" y="156" width="32" height="32" rx="3" fill="#DBEAFE" stroke="#0F2744" strokeWidth="1.8" />
            {/* Lush village trees */}
            <line x1="322" y1="176" x2="322" y2="248" stroke="#0F2744" strokeWidth="4" strokeLinecap="round" />
            <circle cx="322" cy="156" r="32" fill="#86BF99" stroke="#0F2744" strokeWidth="2" />
            <circle cx="304" cy="168" r="20" fill="#A7F3D0" stroke="#0F2744" strokeWidth="1.8" />
            <circle cx="178" cy="112" r="14" fill="#DCFCE7" stroke="#059669" strokeWidth="1.8" />
            <path d="M172 112 L176 116 L185 107" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {![
          "men",
          "disability",
          "children",
          "housing",
          "entrepreneurs",
          "ews",
          "skills",
          "rural",
        ].includes(key) && (
          <g>
            {/* Civic GovtConnect pillared hall fallback */}
            <path d="M90 112 L200 60 L310 112 H90 Z" fill="#0F2744" />
            <rect x="106" y="118" width="28" height="106" rx="3" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
            <rect x="158" y="118" width="28" height="106" rx="3" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
            <rect x="214" y="118" width="28" height="106" rx="3" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
            <rect x="266" y="118" width="28" height="106" rx="3" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
            <rect x="82" y="224" width="236" height="24" rx="4" fill="#1D4ED8" stroke="#0F2744" strokeWidth="2" />
          </g>
        )}
      </svg>
    </div>
  );
}
