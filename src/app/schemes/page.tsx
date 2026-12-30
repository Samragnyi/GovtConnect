import { getCurrentUser } from "@/lib/auth";
import { getProfile, listSchemes } from "@/lib/db";
import {
  detectQueryGenderIntent,
  profileGenderToFilter,
} from "@/lib/scheme-search";
import { SchemeExplorerClient } from "@/components/SchemeExplorerClient";
import { SchemesPageHeader } from "@/components/SchemesPageHeader";

export const dynamic = "force-dynamic";

export default async function SchemesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const schemes = listSchemes();
  const user = await getCurrentUser();
  const profile = user ? getProfile(user.id) : null;

  const qStr = typeof params.q === "string" ? params.q : "";
  const categoryStr = typeof params.category === "string" ? params.category : "All";
  const profileGenderFilter = profileGenderToFilter(profile?.gender);
  const explicitGender =
    typeof params.gender === "string" ? params.gender : null;
  const defaultGender =
    explicitGender ??
    (categoryStr === "women-child" ||
    (profileGenderFilter === "Male" &&
      detectQueryGenderIntent(qStr).explicitFemale)
      ? "All"
      : profileGenderFilter);

  const initialFilters = {
    q: qStr,
    state: typeof params.state === "string" ? params.state : "All",
    district: typeof params.district === "string" ? params.district : "All",
    category: categoryStr,
    level: typeof params.level === "string" ? params.level : "All",
    ageGroup: typeof params.ageGroup === "string" ? params.ageGroup : "All",
    gender: defaultGender,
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
      <SchemesPageHeader />

      <SchemeExplorerClient
        initialSchemes={schemes}
        initialFilters={initialFilters}
      />
    </div>
  );
}
