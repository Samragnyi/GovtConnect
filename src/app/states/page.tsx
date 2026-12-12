import type { Metadata } from "next";
import { listSchemes, listServiceCenters } from "@/lib/db";
import { StatesExplorerClient } from "@/components/StatesExplorerClient";
import { StatesExplorerHeader } from "@/components/StatesExplorerHeader";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/geography";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "State & District Benefits Explorer",
  description:
    "Explore government schemes, state departments, and verified public facilities across all 28 Indian States and 8 Union Territories with interactive map and district filters.",
};

export default async function StatesPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string; district?: string }>;
}) {
  const params = await searchParams;
  const schemes = listSchemes();
  const serviceCenters = listServiceCenters();

  const matchedState = params.state
    ? INDIAN_STATES_AND_UTS.find(
        (s) => s.name.toLowerCase() === params.state?.toLowerCase()
      )?.name || "West Bengal"
    : "West Bengal";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <StatesExplorerHeader />

      <StatesExplorerClient
        schemes={schemes}
        serviceCenters={serviceCenters}
        initialState={matchedState}
        initialDistrict={params.district || "All"}
      />
    </div>
  );
}
