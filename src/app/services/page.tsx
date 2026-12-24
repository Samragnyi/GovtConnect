import type { Metadata } from "next";
import { ServiceDirectoryClient } from "@/components/ServiceDirectoryClient";
import { ServicesHeader } from "@/components/ServicesHeader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Government Public Service Directory",
  description:
    "Search statutory Indian public services across 13 categories—identity & certificates, healthcare, education, employment, transport, banking, and grievance portals.",
};

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <ServicesHeader />
      <ServiceDirectoryClient />
    </div>
  );
}
