import type { Metadata } from "next";
import {
  getDiscoveryCategoryBySlug,
  listSchemes,
  listServiceCenters,
} from "@/lib/db";
import { matchSchemesToCategory } from "@/lib/constants/discovery-categories";
import { HomePageClient } from "@/components/HomePageClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "GovtConnect — Discover Government Benefits You May Be Eligible For",
  description:
    "Find scholarships, financial assistance, healthcare benefits, employment opportunities, and government services based on your needs.",
};

export default function HomePage() {
  const allSchemes = listSchemes();
  const serviceCenters = listServiceCenters();
  const employmentCategory = getDiscoveryCategoryBySlug("employment-skills");
  const categoryCounts: Record<string, number> = {};
  if (employmentCategory) {
    categoryCounts.employment = matchSchemesToCategory(
      allSchemes,
      employmentCategory
    ).length;
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "GovtConnect",
    description:
      "Independent citizen discovery platform for Indian Central and State government benefits and public service centres.",
    potentialAction: {
      "@type": "SearchAction",
      target: "/schemes?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomePageClient
        schemes={allSchemes}
        serviceCenters={serviceCenters}
        categoryCounts={categoryCounts}
      />
    </>
  );
}
