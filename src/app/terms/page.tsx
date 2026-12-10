import Link from "next/link";

export const metadata = {
  title: "Terms of Use",
  description: "Terms governing the use of GovtConnect citizen benefit discovery tools.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-bold text-[#0F2744]">Terms of Use</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
        <h2 className="text-lg font-semibold text-[#0F2744]">1. Informational Guidance Only</h2>
        <p>
          GovtConnect is an independent information discovery platform. Eligibility checks and scheme summaries are informational aids and do not constitute an official government approval, sanction, or legal guarantee.
        </p>
        <h2 className="text-lg font-semibold text-[#0F2744]">2. Official Submission Channels</h2>
        <p>
          All scheme applications, document verifications, and disbursements happen solely through official government portals (such as <code>.gov.in</code> or <code>.nic.in</code>) or authorized public facilitation centres (BSK / CSC).
        </p>
        <h2 className="text-lg font-semibold text-[#0F2744]">3. Zero Fees</h2>
        <p>
          GovtConnect does not charge citizens for discovering schemes or checking eligibility. Never pay unauthorized intermediaries claiming affiliation with GovtConnect.
        </p>
        <p className="pt-2">
          Questions or corrections?{" "}
          <Link href="/support" className="font-semibold text-[#1D4ED8] hover:underline">
            Contact Support &amp; Feedback
          </Link>
        </p>
      </div>
    </div>
  );
}
