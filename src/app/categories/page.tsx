import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SCHEME_CATEGORIES } from "@/lib/constants/categories";
import { listSchemes } from "@/lib/db";
import { CategoryIcon } from "@/components/CategoryIcon";

export const dynamic = "force-dynamic";

export default function CategoriesHubPage() {
  const allSchemes = listSchemes();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744]">
          Category-Based Benefit Discovery
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-3xl">
          Explore dedicated discovery modules for students, women, senior citizens, farmers, job seekers, healthcare seekers, persons with disabilities, and low-income families. Every module highlights actual scheme eligibility rules rather than assuming universal coverage.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {SCHEME_CATEGORIES.map((cat) => {
          const matched = allSchemes.filter((s) => s.category === cat.slug);
          return (
            <div
              key={cat.slug}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${cat.accentBg} ${cat.accentText}`}
                    >
                      <CategoryIcon name={cat.iconName} className="h-6 w-6" />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-[#0F2744]">
                        {cat.title}
                      </h2>
                      <p className="text-xs text-slate-500">
                        Target audience: {cat.audience}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 border border-blue-100">
                    {matched.length} {matched.length === 1 ? "scheme" : "schemes"}
                  </span>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {cat.description}
                </p>

                {matched.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {matched.slice(0, 3).map((s) => (
                      <Link
                        key={s.scheme_id}
                        href={`/schemes/${s.slug}`}
                        className="rounded-lg bg-[#F5F9FF] border border-blue-100 px-2.5 py-1 text-xs font-medium text-[#0F2744] hover:border-blue-300"
                      >
                        {s.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <Link
                  href={`/eligibility?category=${cat.slug}`}
                  className="text-xs font-semibold text-slate-600 hover:text-blue-700"
                >
                  Check Eligibility in {cat.shortTitle}
                </Link>
                <Link
                  href={`/categories/${cat.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                >
                  Open {cat.shortTitle} Module
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
