import Link from "next/link";
import { ShieldCheck, Lock } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-blue-100 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-blue-100 bg-[#F5F9FF] p-4 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs leading-relaxed text-slate-700">
            <strong className="text-[#0F2744]">Public Transparency & Independence Notice:</strong>{" "}
            GovtConnect is an independent citizen information and discovery service, NOT affiliated with any Central or State Government ministry. Scheme records marked{" "}
            <span className="font-semibold text-blue-800">Demonstration Sample</span> or{" "}
            <span className="font-semibold text-amber-800">Unverified</span> must always be confirmed on official{" "}
            <code className="text-[11px] bg-white px-1 py-0.5 rounded border border-slate-200">.gov.in</code> portals before applying.
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#0F2744] shrink-0">
            <Lock className="h-3.5 w-3.5 text-blue-700" />
            Privacy-First • No Aadhaar Required
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-4 text-sm">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="font-bold text-[#0F2744] text-base">GovtConnect</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Helping Indian citizens discover relevant schemes, scholarships, healthcare, employment, and public services — starting with West Bengal pilot depth and Pan-India Central coverage.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#0F2744] mb-3 text-xs uppercase tracking-wider">
              Discovery Modules
            </h3>
            <ul className="space-y-2 text-xs">
              <li><Link href="/schemes" className="hover:text-blue-700">Government Scheme Explorer</Link></li>
              <li><Link href="/eligibility" className="hover:text-blue-700">Smart Eligibility Checker</Link></li>
              <li><Link href="/categories" className="hover:text-blue-700">Category Discovery</Link></li>
              <li><Link href="/states" className="hover:text-blue-700">State & District Explorer</Link></li>
              <li><Link href="/services" className="hover:text-blue-700">Government Service Directory</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-[#0F2744] mb-3 text-xs uppercase tracking-wider">
              Citizen Workspace
            </h3>
            <ul className="space-y-2 text-xs">
              <li><Link href="/dashboard" className="hover:text-blue-700">Personalized Benefits Dashboard</Link></li>
              <li><Link href="/documents" className="hover:text-blue-700">Document Prep Assistant</Link></li>
              <li><Link href="/applications" className="hover:text-blue-700">Application Tracking</Link></li>
              <li><Link href="/compare" className="hover:text-blue-700">Scheme Comparison</Link></li>
              <li><Link href="/notifications" className="hover:text-blue-700">Notifications & Reminders</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-[#0F2744] mb-3 text-xs uppercase tracking-wider">
              Help, Privacy & Governance
            </h3>
            <ul className="space-y-2 text-xs">
              <li><Link href="/assistant" className="hover:text-blue-700">AI Government Assistant</Link></li>
              <li><Link href="/support" className="hover:text-blue-700">User Support & Feedback</Link></li>
              <li><Link href="/profile" className="hover:text-blue-700">Data Export & Account Deletion</Link></li>
              <li><Link href="/admin" className="hover:text-blue-700">Admin & Content Verification</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-5 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} GovtConnect — Independent Citizen Discovery Platform.</p>
          <p>Never share OTPs, passwords, Aadhaar numbers, or bank PINs on this or any third-party chat.</p>
        </div>
      </div>
    </footer>
  );
}
