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
    district: typeof params.district === "string" ? params.district : "All",
    category: typeof params.category === "string" ? params.category : "All",
    level: typeof params.level === "string" ? params.level : "All",
    ageGroup: typeof params.ageGroup === "string" ? params.ageGroup : "All",
    gender: typeof params.gender === "string" ? params.gender : "All",
    occupation: typeof params.occupation === "string" ? params.occupation : "All",
    education: typeof params.education === "string" ? params.education : "All",
    incomeBracket:
      typeof params.incomeBracket === "string" ? params.incomeBracket : "All",
    socialCategory:
      typeof params.socialCategory === "string" ? params.socialCategory : "All",
    benefitType:
      typeof params.benefitType === "string" ? params.benefitType : "All",
    status: typeof params.status === "string" ? params.status : "All",
    age: typeof params.age === "string" ? params.age : "",
    maxIncome: typeof params.maxIncome === "string" ? params.maxIncome : "",
    verification:
      typeof params.verification === "string" ? params.verification : "All",
    sort: typeof params.sort === "string" ? params.sort : "most_relevant",
    view: typeof params.view === "string" ? params.view : "grid",
    page: typeof params.page === "string" ? params.page : "1",
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2744]">
          Government Scheme Explorer
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl leading-relaxed">
          Search and compare Central, State, and District public welfare schemes without signing in. Every entry shows its source verification state and never claims an application window is open unless verified.
        </p>
      </div>

      <SchemeExplorerClient
        initialSchemes={schemes}
        initialFilters={initialFilters}
      />
    </div>
  );
}
