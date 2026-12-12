import type { Metadata } from "next";
import { notFound } from "next/navigation";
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
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <StateDetailClient
        stateProfile={profile}
        schemes={schemes}
        serviceCenters={serviceCenters}
      />
    </div>
  );
}
