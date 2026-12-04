import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FileCheck2,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SCHEME_CATEGORIES } from "@/lib/constants/categories";
import { listSchemes, listServiceCenters } from "@/lib/db";
import { CategoryIcon } from "@/components/CategoryIcon";
import { SchemeCard } from "@/components/SchemeCard";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const allSchemes = listSchemes();
  const serviceCenters = listServiceCenters();
  const featuredSchemes = allSchemes.slice(0, 6);

  return (
    <div className="pb-16">
      {/* Hero Section */}
      <section className="border-b border-blue-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-800">
                <MapPin className="h-3.5 w-3.5" />
                All-India Coverage • West Bengal Pilot Deep Directory
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0F2744] leading-[1.15]">
                Tell us about yourself.{" "}
                <span className="text-[#1D4ED8]">
                  Discover benefits & services built for you.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                GovtConnect eliminates the hassle of searching dozens of scattered portals. Explore Central, State, and District schemes using transparent eligibility rules, document checklists, and verified official links—no Aadhaar required to browse.
              </p>

              {/* Quick Search Bar */}
              <form
                action="/schemes"
                method="GET"
                className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="search"
                    name="q"
                    placeholder="Search scholarships, farmer aid, Swasthya Sathi, pension..."
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-3 text-sm text-[#0F2744] shadow-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1E40AF] transition cursor-pointer"
                >
                  Search Schemes
                </button>
              </form>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/eligibility"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F2744] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition"
                >
                  <Sparkles className="h-4 w-4 text-sky-300" />
                  Check My Eligibility
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/states"
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-3 text-sm font-semibold text-[#0F2744] hover:bg-blue-100 transition"
                >
                  <Compass className="h-4 w-4 text-blue-700" />
                  Explore States & West Bengal Pilot
                </Link>
              </div>
            </div>

            {/* Clean Civic SVG Illustration Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-blue-100 bg-[#F5F9FF] p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-800">
                    Personalized Matching Preview
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 border border-blue-100">
                    Rule-Based Engine
                  </span>
                </div>

                {/* Minimal Civic Diagram SVG */}
                <svg
                  viewBox="0 0 360 170"
                  className="w-full h-auto mb-4"
                  role="img"
                  aria-label="Illustration showing citizen profile matching to schemes and documents"
                >
                  <rect x="10" y="18" width="104" height="134" rx="12" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
                  <circle cx="62" cy="52" r="16" fill="#DBEAFE" />
                  <path d="M40 94 C40 78, 84 78, 84 94" fill="#93C5FD" />
                  <rect x="26" y="106" width="72" height="8" rx="4" fill="#1D4ED8" />
                  <rect x="32" y="122" width="60" height="6" rx="3" fill="#CBD5E1" />
                  <rect x="36" y="134" width="52" height="6" rx="3" fill="#E2E8F0" />

                  <path d="M122 85 L154 85" stroke="#1D4ED8" strokeWidth="2" strokeDasharray="4 4" />
                  <circle cx="158" cy="85" r="4" fill="#1D4ED8" />

                  <rect x="168" y="18" width="182" height="40" rx="10" fill="#FFFFFF" stroke="#BBF7D0" strokeWidth="1.5" />
                  <circle cx="188" cy="38" r="8" fill="#D1FAE5" />
                  <rect x="204" y="30" width="96" height="7" rx="3.5" fill="#0F2744" />
                  <rect x="204" y="42" width="64" height="5" rx="2.5" fill="#64748B" />

                  <rect x="168" y="66" width="182" height="40" rx="10" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
                  <circle cx="188" cy="86" r="8" fill="#DBEAFE" />
                  <rect x="204" y="78" width="110" height="7" rx="3.5" fill="#0F2744" />
                  <rect x="204" y="90" width="78" height="5" rx="2.5" fill="#64748B" />

                  <rect x="168" y="114" width="182" height="40" rx="10" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                  <circle cx="188" cy="134" r="8" fill="#F1F5F9" />
                  <rect x="204" y="126" width="88" height="7" rx="3.5" fill="#0F2744" />
                  <rect x="204" y="138" width="102" height="5" rx="2.5" fill="#64748B" />
                </svg>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-white p-3 border border-blue-100">
                    <p className="text-2xl font-bold text-[#1D4ED8]">{allSchemes.length}</p>
                    <p className="text-slate-600 mt-0.5">Structured Schemes</p>
                  </div>
                  <div className="rounded-xl bg-white p-3 border border-blue-100">
                    <p className="text-2xl font-bold text-[#0F2744]">28 + 8</p>
                    <p className="text-slate-600 mt-0.5">States & UTs Supported</p>
                  </div>
                  <div className="rounded-xl bg-white p-3 border border-blue-100">
                    <p className="text-2xl font-bold text-[#0F2744]">23</p>
                    <p className="text-slate-600 mt-0.5">WB Pilot Districts</p>
                  </div>
                  <div className="rounded-xl bg-white p-3 border border-blue-100">
                    <p className="text-2xl font-bold text-[#1D4ED8]">{serviceCenters.length}</p>
                    <p className="text-slate-600 mt-0.5">Facilitation Centres</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category-Based Discovery */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-2xl font-bold text-[#0F2744]">
              Browse Benefits by Category
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Every category enforces actual eligibility rules—never assuming everyone in a group qualifies automatically.
            </p>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
          >
            View all category guides
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SCHEME_CATEGORIES.map((cat) => {
            const count = allSchemes.filter((s) => s.category === cat.slug).length;
            return (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${cat.accentBg} ${cat.accentText}`}
                  >
                    <CategoryIcon name={cat.iconName} />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {count} {count === 1 ? "scheme" : "schemes"}
                  </span>
                </div>
                <h3 className="font-semibold text-[#0F2744] group-hover:text-[#1D4ED8] transition">
                  {cat.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {cat.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Schemes */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#0F2744]">
              Featured Central & West Bengal Schemes
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Clearly labeled with source verification status and demonstration notices until live government APIs are connected.
            </p>
          </div>
          <Link
            href="/schemes"
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-[#1D4ED8] hover:bg-blue-50"
          >
            Open Full Explorer
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredSchemes.map((scheme) => (
            <SchemeCard key={scheme.scheme_id} scheme={scheme} />
          ))}
        </div>
      </section>

      {/* How It Works & Citizen Tools */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-blue-100 bg-white p-6 sm:p-10 shadow-sm">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl font-bold text-[#0F2744]">
              From Discovery to Official Application
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Use GovtConnect as an anonymous visitor or create a secure profile to save schemes, prepare documents, and track applications.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl bg-[#F5F9FF] p-5 border border-blue-100">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1D4ED8] text-white mb-3">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-[#0F2744]">1. Check Real Eligibility</h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Answer simple questions about age, state/district, income, occupation, and education. See exactly which rules match and which conditions need verification.
              </p>
              <Link href="/eligibility" className="mt-3 inline-block text-xs font-semibold text-[#1D4ED8] hover:underline">
                Start Eligibility Checker →
              </Link>
            </div>

            <div className="rounded-xl bg-[#F5F9FF] p-5 border border-blue-100">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1D4ED8] text-white mb-3">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-[#0F2744]">2. Prepare Documents</h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Review issuing authorities and readiness checklists for every scheme—without ever uploading or exposing Aadhaar numbers or sensitive IDs.
              </p>
              <Link href="/documents" className="mt-3 inline-block text-xs font-semibold text-[#1D4ED8] hover:underline">
                Open Document Assistant →
              </Link>
            </div>

            <div className="rounded-xl bg-[#F5F9FF] p-5 border border-blue-100">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1D4ED8] text-white mb-3">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-[#0F2744]">3. Apply Officially & Track</h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Follow step-by-step instructions to official government portals or locate nearby Bangla Sahayata Kendras (BSK) & CSCs.
              </p>
              <Link href="/services" className="mt-3 inline-block text-xs font-semibold text-[#1D4ED8] hover:underline">
                Browse Service Directory →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
