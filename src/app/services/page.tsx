import type { Metadata } from "next";
import { listServiceCenters } from "@/lib/db";
import { ServiceDirectoryClient } from "@/components/ServiceDirectoryClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Government Public Service Directory",
  description:
    "Search statutory Indian public services across 13 categories—identity & certificates, healthcare, education, employment, transport, banking, grievance portals, and nearest verified facilities.",
};

export default function ServicesPage() {
  const centers = listServiceCenters();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <header className="space-y-2">
        <p className="text-xs text-slate-600">
          Statutory Public Services · 13 Categories · Nearest Verified Facilities
        </p>
        <h1 className="font-display text-3xl font-bold text-[#0F2744] text-balance">
          Government Public Service Directory
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
          Browse essential Central, State, and Local public services beyond welfare schemes—including identity documents, certificates, OPD hospital booking, licences, RTI, grievances, and nearby verified public facilitation centres.
        </p>
      </header>

      <ServiceDirectoryClient initialCenters={centers} />
    </div>
  );
}
