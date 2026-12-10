import Link from "next/link";

export const metadata = {
  title: "Privacy Policy",
  description: "How GovtConnect handles citizen data, privacy, and voluntary profile attributes.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-bold text-[#0F2744]">Privacy Policy</h1>
      <p className="text-sm text-slate-600">
        GovtConnect is designed around data minimization. You can browse schemes, check eligibility, and explore service centres without creating an account or submitting sensitive personal identifiers.
      </p>
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
        <h2 className="text-lg font-semibold text-[#0F2744]">1. Sensitive Identifiers Never Collected</h2>
        <p>
          GovtConnect never requests or stores Aadhaar numbers, PAN numbers, OTPs, bank account numbers, IFSC codes, or netbanking credentials.
        </p>
        <h2 className="text-lg font-semibold text-[#0F2744]">2. Voluntary Account &amp; Profile Information</h2>
        <p>
          If you create an account, attributes such as age, state, district, occupation, education level, and annual household income bracket are stored solely to match schemes and manage your saved bookmarks and checklists.
        </p>
        <h2 className="text-lg font-semibold text-[#0F2744]">3. Full Export &amp; Permanent Deletion</h2>
        <p>
          Signed-in citizens can download their complete account record as JSON or permanently delete their account and associated records anytime from the{" "}
          <Link href="/profile" className="font-semibold text-[#1D4ED8] hover:underline">
            Profile &amp; Privacy
          </Link>{" "}
          page.
        </p>
      </div>
    </div>
  );
}
