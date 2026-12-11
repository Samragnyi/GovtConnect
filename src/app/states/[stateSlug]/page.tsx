import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { listSchemes, listServiceCenters } from "@/lib/db";
import { getStateProfileBySlug } from "@/lib/constants/location-explorer";
import { StateDetailClient } from "@/components/StateDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ stateSlug: string }>;
}): Promise<Metadata> {
  const { stateSlug } = await params;
  const profile = getStateProfileBySlug(stateSlug);
  if (!profile) {
    return { title: "State Not Found" };
  }
  return {
    title: `${profile.name} Government Schemes, Departments & Public Facilities`,
    description: profile.overview,
  };
}

export default async function StateDetailPage({
  params,
}: {
  params: Promise<{ stateSlug: string }>;
}) {
  const { stateSlug } = await params;
  const profile = getStateProfileBySlug(stateSlug);
  if (!profile) {
    notFound();
  }

  const schemes = listSchemes();
  const serviceCenters = listServiceCenters();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2">
        <Link href="/states" className="hover:text-[#1D4ED8] hover:underline">
          State &amp; District Explorer
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-[#0F2744]">{profile.name}</span>
      </nav>

      {/* State Header */}
      <header className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs text-slate-600">
              {profile.type} · {profile.region} India · Capital: {profile.capital} ·{" "}
              <strong className="text-[#1D4ED8] font-medium">
                {profile.pilotStatus}
              </strong>
            </p>
            <h1 className="font-display text-3xl font-bold text-[#0F2744] text-balance">
              {profile.name} — Government Benefits &amp; Public Services
            </h1>
            <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
              {profile.overview}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            {profile.officialPortal && (
              <a
                href={profile.officialPortal}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] max-w-full items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
              >
                <span className="truncate">{profile.officialPortalLabel}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            )}
            <Link
              href={`/eligibility?state=${encodeURIComponent(profile.name)}`}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 whitespace-nowrap"
            >
              Check Eligibility
            </Link>
          </div>
        </div>
      </header>

      <StateDetailClient
        stateProfile={profile}
        schemes={schemes}
        serviceCenters={serviceCenters}
      />
    </div>
  );
}
