import Link from "next/link";

export const metadata = {
  title: "Disclaimer",
  description: "Independence notice and official verification disclaimer for GovtConnect.",
};

export default function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-bold text-[#0F2744]">Platform Disclaimer</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>
          <strong>Independent Platform Notice:</strong> GovtConnect is NOT an official government website and is not affiliated with, endorsed by, or operated on behalf of the Government of India, the Government of West Bengal, or any State or District authority.
        </p>
        <p>
          <strong>Verification &amp; Rule Changes:</strong> Government schemes, benefit amounts, income ceilings, and application deadlines are periodically revised through official Government Orders (GOs) and circulars. Always verify current rules directly on the linked official portal before applying.
        </p>
        <p>
          If you notice outdated details, broken URLs, or local circular updates, please report them on our{" "}
          <Link href="/support" className="font-semibold text-[#1D4ED8] hover:underline">
            Scheme Correction &amp; Feedback page
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
