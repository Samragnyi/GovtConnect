import { notFound } from "next/navigation";
import { matchSchemesToCategory } from "@/lib/constants/discovery-categories";
import {
  getDiscoveryCategoryBySlug,
  listDiscoveryCategories,
  listSchemes,
} from "@/lib/db";
import {
  CategoryLandingClient,
  type RelatedCategorySummary,
} from "@/components/CategoryLandingClient";

export const dynamic = "force-dynamic";

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sub?: string }>;
}) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;

  const category = getDiscoveryCategoryBySlug(slug);
  if (!category) notFound();

  const allSchemes = listSchemes();
  const matchedSchemes = matchSchemesToCategory(allSchemes, category);
  const allCategories = listDiscoveryCategories(false);

  const bySlug = new Map(allCategories.map((c) => [c.slug, c]));
  const relatedOrdered = category.related_slugs
    .map((s) => bySlug.get(s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c && c.slug !== category.slug));

  const fallbackRelated =
    relatedOrdered.length > 0
      ? relatedOrdered
      : allCategories.filter((c) => c.slug !== category.slug).slice(0, 4);

  const relatedCategories: RelatedCategorySummary[] = fallbackRelated
    .slice(0, 4)
    .map((rel) => ({
      slug: rel.slug,
      title: rel.title,
      short_title: rel.short_title,
      description: rel.description,
      icon_name: rel.icon_name,
      matchedCount: matchSchemesToCategory(allSchemes, rel).length,
    }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <CategoryLandingClient
        category={category}
        matchedSchemes={matchedSchemes}
        relatedCategories={relatedCategories}
        initialSubSlug={resolvedSearchParams?.sub}
      />
    </div>
  );
}
