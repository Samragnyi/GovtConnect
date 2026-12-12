import { EligibilityCheckerClient } from "@/components/EligibilityCheckerClient";
import { EligibilityHeader } from "@/components/EligibilityHeader";

export const dynamic = "force-dynamic";

export default async function EligibilityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const initialCategory =
    typeof params.category === "string" ? params.category : "All";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <EligibilityHeader />
      <EligibilityCheckerClient initialCategory={initialCategory} />
    </div>
  );
}
