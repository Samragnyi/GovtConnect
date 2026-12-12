import { matchSchemesToCategory } from "@/lib/constants/discovery-categories";
import { listDiscoveryCategories, listSchemes } from "@/lib/db";
import {
  CategoriesHubClient,
  type CategoryHubItem,
} from "@/components/CategoriesHubClient";
import { CategoriesHubHeader } from "@/components/CategoriesHubHeader";

export const dynamic = "force-dynamic";

export default function CategoriesHubPage() {
  const categories = listDiscoveryCategories(false);
  const allSchemes = listSchemes();

  const items: CategoryHubItem[] = categories.map((category) => {
    const matched = matchSchemesToCategory(allSchemes, category);
    return {
      category,
      matchedCount: matched.length,
      previewSchemes: matched.slice(0, 3).map((s) => ({
        scheme_id: s.scheme_id,
        slug: s.slug,
        name: s.name,
      })),
    };
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <CategoriesHubHeader count={categories.length} />
      <CategoriesHubClient items={items} />
    </div>
  );
}
