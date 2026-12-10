import { listSchemes } from "@/lib/db";
import { SchemeExplorerClient } from "@/components/SchemeExplorerClient";

export const dynamic = "force-dynamic";

export default async function SchemesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const schemes = listSchemes();

  const initialFilters = {
    q: typeof params.q === "string" ? params.q : "",
    state: typeof params.state === "string" ? params.state : "All",
    category: typeof params.category === "string" ? params.category : "All",
    level: typeof params.level === "string" ? params.level : "All",
    gender: typeof params.gender === "string" ? params.gender : "All",
    occupation: typeof params.occupation === "string" ? params.occupation : "All",
    education: typeof params.education === "string" ? params.education : "All",
    age: typeof params.age === "string" ? params.age : "",
    maxIncome: typeof params.maxIncome === "string" ? params.maxIncome : "",
    verification:
      typeof params.verification === "string" ? params.verification : "All",
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-[#0F2744]">
          Government Scheme Explorer
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Browse Central, State, and District schemes without signing in. Filter by location, age, gender, occupation, annual income, education, and verification status.
        </p>
      </div>

      <SchemeExplorerClient
        initialSchemes={schemes}
        initialFilters={initialFilters}
      />
    </div>
  );
}
