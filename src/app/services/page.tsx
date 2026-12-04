import { listServiceCenters } from "@/lib/db";
import { ServiceDirectoryClient } from "@/components/ServiceDirectoryClient";

export const dynamic = "force-dynamic";

export default function ServicesPage() {
  const centers = listServiceCenters();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744]">
          Government Service Directory
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Locate public citizen facilitation centres—including Bangla Sahayata Kendras (BSKs), Common Service Centres (CSCs), District Social Welfare Offices, Agriculture Helpdesks, and Employment Exchanges. Always confirm local timings before visiting.
        </p>
      </div>

      <ServiceDirectoryClient initialCenters={centers} />
    </div>
  );
}
