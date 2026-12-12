import { AccessibilityControlsClient } from "@/components/AccessibilityControlsClient";

export const metadata = {
  title: "Accessibility & Simplified Mode",
  description:
    "Activate GovtConnect Simplified Accessibility Mode, switch regional languages, and access larger citizen navigation shortcuts.",
};

export default function AccessibilityPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <AccessibilityControlsClient />
    </div>
  );
}
