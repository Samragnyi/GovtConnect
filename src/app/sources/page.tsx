import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { listSchemes } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Official Sources & References",
  description: "Directory of official government portals and departments referenced across GovtConnect.",
};

export default function SourcesPage() {
  const schemes = listSchemes();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744]">Official Sources &amp; Portal References</h1>
        <p className="mt-2 text-sm text-slate-600">
          Every scheme listed in GovtConnect links directly to its originating Central or State government department and portal wherever verified.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <th className="p-4">Scheme</th>
              <th className="p-4">Department / Source</th>
              <th className="p-4">State Coverage</th>
              <th className="p-4">Last Reviewed</th>
              <th className="p-4">Official Portal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {schemes.map((s) => (
              <tr key={s.scheme_id} className="hover:bg-slate-50/60">
                <td className="p-4 font-medium text-[#0F2744]">
                  <Link href={`/schemes/${s.slug}`} className="hover:text-[#1D4ED8] hover:underline">
                    {s.name}
                  </Link>
                </td>
                <td className="p-4 text-slate-600">{s.official_source}</td>
                <td className="p-4 text-slate-600 whitespace-nowrap">{s.state_coverage}</td>
                <td className="p-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {s.last_verified_date || "Pending review"}
                </td>
                <td className="p-4 whitespace-nowrap">
                  {s.official_url ? (
                    <a
                      href={s.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline"
                    >
                      Visit Portal <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-xs text-amber-700">Pending verification</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
