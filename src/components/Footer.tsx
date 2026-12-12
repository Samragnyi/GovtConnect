import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-4 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-base font-bold text-[#0F2744]">
                GovtConnect
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-600 max-w-sm">
              Independent citizen information platform helping people across India discover Central and State government benefits, eligibility criteria, required documents, and local public facilitation centres.
            </p>
            <p className="text-xs text-slate-500">
              No Aadhaar, OTP, or banking credentials are required to browse or check eligibility.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#0F2744] mb-3.5">
              Discovery
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/schemes" className="hover:text-[#1D4ED8] transition-colors">
                  Explore Schemes
                </Link>
              </li>
              <li>
                <Link href="/eligibility" className="hover:text-[#1D4ED8] transition-colors">
                  Eligibility Checker
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-[#1D4ED8] transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/states" className="hover:text-[#1D4ED8] transition-colors">
                  States &amp; Districts
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-[#1D4ED8] transition-colors">
                  Government Services
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#0F2744] mb-3.5">
              Citizen Workspace
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/documents" className="hover:text-[#1D4ED8] transition-colors">
                  Document Preparation
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-[#1D4ED8] transition-colors">
                  Scheme Comparison
                </Link>
              </li>
              <li>
                <Link href="/applications" className="hover:text-[#1D4ED8] transition-colors">
                  Application Tracker
                </Link>
              </li>
              <li>
                <Link href="/assistant" className="hover:text-[#1D4ED8] transition-colors">
                  AI Government Assistant
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#1D4ED8] transition-colors">
                  Benefits Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#0F2744] mb-3.5">
              Governance &amp; Policies
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <li>
                <Link href="/#about-us" className="hover:text-[#1D4ED8] transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-[#1D4ED8] transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#1D4ED8] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#1D4ED8] transition-colors">
                  Terms
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="hover:text-[#1D4ED8] transition-colors">
                  Disclaimer
                </Link>
              </li>
              <li>
                <Link href="/sources" className="hover:text-[#1D4ED8] transition-colors">
                  Sources
                </Link>
              </li>
              <li>
                <Link href="/accessibility" className="hover:text-[#1D4ED8] transition-colors">
                  Simplified Mode &amp; Accessibility
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-[#1D4ED8] transition-colors">
                  Feedback
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} GovtConnect — Independent Citizen Benefits Information Platform.
          </p>
          <p>
            Applications are processed exclusively on official government (.gov.in / .nic.in) portals and authorized centres.
          </p>
        </div>
      </div>
    </footer>
  );
}
