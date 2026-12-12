import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listSchemes, listServiceCenters } from "@/lib/db";
import {
  getDistrictNameBySlug,
  getStateProfileBySlug,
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <DistrictDetailClient
        stateProfile={stateProfile}
        districtName={districtName}
        schemes={schemes}
        serviceCenters={serviceCenters}
      />
    </div>
  );
}
