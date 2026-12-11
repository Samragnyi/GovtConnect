import { EligibilityCheckerClient } from "@/components/EligibilityCheckerClient";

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
      <div>
        <h1 className="font-display text-3xl font-bold text-[#0F2744]">
          Smart Government Scheme Eligibility Checker
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
          Answer a short multi-step questionnaire covering personal, education, financial, and household criteria to inspect rule-by-rule scheme matches, required documents, and official verification sources.
        </p>
      </div>

      <EligibilityCheckerClient initialCategory={initialCategory} />
    </div>
  );
}
