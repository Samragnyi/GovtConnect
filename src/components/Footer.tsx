"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export function Footer() {
  const { ui, language } = useApp();
  const hi = language === "hi";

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
                {ui.common.brandName}
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-600 max-w-sm">
              {ui.footer.description}
            </p>
            <p className="text-xs text-slate-500">{ui.footer.antiFraud}</p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#0F2744] mb-3.5">
              {ui.footer.discoverHeading}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/schemes" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.welfareSchemes}
                </Link>
              </li>
              <li>
                <Link href="/eligibility" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.eligibilityChecker}
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.browseByCategory}
                </Link>
              </li>
              <li>
                <Link href="/states" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.statesAndDistricts}
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.publicServiceDirectory}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#0F2744] mb-3.5">
              {hi ? "नागरिक कार्यक्षेत्र" : "Citizen Workspace"}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/documents" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.documentAssistant}
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.compareSchemes}
                </Link>
              </li>
              <li>
                <Link href="/applications" className="hover:text-[#1D4ED8] transition-colors">
                  {hi ? "आवेदन ट्रैकर" : "Application Tracker"}
                </Link>
              </li>
              <li>
                <Link href="/assistant" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.voiceAiAssistant}
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.citizenDashboard}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#0F2744] mb-3.5">
              {ui.footer.supportHeading}
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <li>
                <Link href="/#about-us" className="hover:text-[#1D4ED8] transition-colors">
                  {hi ? "परिचय" : "About"}
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-[#1D4ED8] transition-colors">
                  {hi ? "संपर्क" : "Contact"}
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.privacyPolicy}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.termsOfUse}
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.aboutDisclaimer}
                </Link>
              </li>
              <li>
                <Link href="/sources" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.officialSources}
                </Link>
              </li>
              <li>
                <Link href="/accessibility" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.accessibilityMode}
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-[#1D4ED8] transition-colors">
                  {ui.footer.supportFeedback}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {ui.footer.bottomCopyright}
          </p>
          <p>{ui.footer.bottomVerification}</p>
        </div>
      </div>
    </footer>
  );
}
