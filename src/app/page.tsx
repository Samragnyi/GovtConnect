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
  const homeCategorySlugs: Array<[string, string]> = [
    ["students", "scholarships"],
    ["women", "women-girls"],
    ["senior-citizens", "senior-citizens"],
    ["farmers", "farmers"],
    ["employment", "employment-skills"],
    ["healthcare", "healthcare"],
    ["disability", "disability"],
    ["housing", "housing-finance"],
    ["entrepreneurs", "entrepreneurs-msme"],
    ["children-families", "children-families"],
  ];
  const categoryCounts: Record<string, number> = {};
  for (const [cardId, slug] of homeCategorySlugs) {
    const category = getDiscoveryCategoryBySlug(slug);
    if (category) {
      categoryCounts[cardId] = matchSchemesToCategory(
        allSchemes,
        category
      ).length;
    }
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
        serviceCenterCount={serviceCenters.length}
        categoryCounts={categoryCounts}
        googleMapsApiKey={
          process.env.VITE_GOOGLE_MAPS_API_KEY ||
          process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
          ""
        }
      />
    </>
  );
}
