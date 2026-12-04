import { listSchemes, listServiceCenters } from "@/lib/db";
import { StatesExplorerClient } from "@/components/StatesExplorerClient";

export const dynamic = "force-dynamic";

export default function StatesPage() {
  const schemes = listSchemes();
  const serviceCenters = listServiceCenters();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744]">
          State & District Benefits Explorer
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Built to support all 28 Indian States and 8 Union Territories, featuring deep state and district-level pilot coverage for West Bengal alongside Pan-India Central Government schemes.
        </p>
      </div>

      <StatesExplorerClient schemes={schemes} serviceCenters={serviceCenters} />
    </div>
  );
}
