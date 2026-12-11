import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listSchemes, listServiceCenters } from "@/lib/db";
import {
  getDistrictNameBySlug,
  getStateProfileBySlug,
  getSupportedLocalBodies,
} from "@/lib/constants/location-explorer";
import { DistrictDetailClient } from "@/components/DistrictDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ stateSlug: string; districtSlug: string }>;
}): Promise<Metadata> {
  const { stateSlug, districtSlug } = await params;
  const stateProfile = getStateProfileBySlug(stateSlug);
  const districtName = stateProfile
    ? getDistrictNameBySlug(stateProfile.name, districtSlug)
    : undefined;

  if (!stateProfile || !districtName) {
    return { title: "District Not Found" };
  }

  return {
    title: `${districtName}, ${stateProfile.name} — Schemes & Public Facilities`,
    description: `Explore district-level, state, and central government schemes alongside verified public hospitals, schools, employment exchanges, and facilitation centres in ${districtName}, ${stateProfile.name}.`,
  };
}

export default async function DistrictDetailPage({
  params,
}: {
  params: Promise<{ stateSlug: string; districtSlug: string }>;
}) {
  const { stateSlug, districtSlug } = await params;
  const stateProfile = getStateProfileBySlug(stateSlug);
  const districtName = stateProfile
    ? getDistrictNameBySlug(stateProfile.name, districtSlug)
    : undefined;

  if (!stateProfile || !districtName) {
    notFound();
  }

  const schemes = listSchemes();
  const serviceCenters = listServiceCenters();
  const localBodiesCount = getSupportedLocalBodies(
    stateProfile.name,
    districtName
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs text-slate-500 flex flex-wrap items-center gap-2"
      >
        <Link href="/states" className="hover:text-[#1D4ED8] hover:underline">
          State &amp; District Explorer
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/states/${stateProfile.slug}`}
          className="hover:text-[#1D4ED8] hover:underline"
        >
          {stateProfile.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-[#0F2744]">{districtName}</span>
      </nav>

      {/* District Header */}
      <header className="rounded-xl border border-slate-200 bg-white p-6 space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs text-slate-600">
              {districtName} District · {stateProfile.name} ({stateProfile.type}) ·{" "}
              {localBodiesCount > 0
                ? `${localBodiesCount} mapped local bodies`
                : "Block/Municipality mapping expanding"}
            </p>
            <h1 className="font-display text-3xl font-bold text-[#0F2744] text-balance">
              {districtName}, {stateProfile.name} — Local Schemes &amp; Facilities
            </h1>
            <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
              Review district-level initiatives, State and Central government benefits, and verified public-service locations in {districtName}.
            </p>
          </div>

          <Link
            href={`/states/${stateProfile.slug}`}
            className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Back to {stateProfile.name} Overview
          </Link>
        </div>
      </header>

      <DistrictDetailClient
        stateProfile={stateProfile}
        districtName={districtName}
        schemes={schemes}
        serviceCenters={serviceCenters}
      />
    </div>
  );
}
