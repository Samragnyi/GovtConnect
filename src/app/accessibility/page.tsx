import Link from "next/link";

export const metadata = {
  title: "Accessibility Statement",
  description: "GovtConnect commitment to WCAG AA accessibility, keyboard navigation, and inclusive citizen access.",
};

export default function AccessibilityPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="text-3xl font-bold text-[#0F2744]">Accessibility Statement</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>
          GovtConnect is built to be usable by every citizen, including users relying on screen readers, keyboard-only navigation, mobile touch screens, and reduced-motion preferences.
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>WCAG AA Contrast:</strong> Text and interactive elements maintain accessible contrast ratios without relying on color alone to signal status.</li>
          <li><strong>Keyboard &amp; Focus Support:</strong> Skip-to-main-content navigation, visible focus outlines, and native form semantics across filters, selectors, and drawers.</li>
          <li><strong>Motion Sensitivity:</strong> Respects system <code>prefers-reduced-motion</code> settings.</li>
          <li><strong>Multilingual Interface:</strong> Core homepage and navigation controls support English, Hindi, and Bengali.</li>
        </ul>
        <p>
          Encounter an accessibility barrier? Please let us know via{" "}
          <Link href="/support" className="font-semibold text-[#1D4ED8] hover:underline">
            Feedback &amp; Support
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
