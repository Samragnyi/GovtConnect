import type { Metadata } from "next";
import { listSchemes } from "@/lib/db";
import { DocumentAssistantClient } from "@/components/DocumentAssistantClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Document Assistant & Application Walkthrough",
  description:
    "Prepare required documents, verify issuing authorities, check renewal rules and accepted alternatives, and follow the 7-step application walkthrough for Indian government schemes.",
};

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ scheme?: string }>;
}) {
  const params = await searchParams;
  const schemes = listSchemes();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <header className="space-y-2">
        <p className="text-xs text-slate-600">
          Document Readiness · Issuing Authorities · 7-Stage Walkthrough · Application Reference Storage
        </p>
        <h1 className="font-display text-3xl font-bold text-[#0F2744] text-balance">
          Document Assistant &amp; Application Guide
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
          Prepare required identity proofs, income certificates, caste proofs, marksheet copies, and bank passbooks before visiting an official government portal or local facilitation desk. Follow the step-by-step walkthrough to ensure full compliance.
        </p>
      </header>

      <DocumentAssistantClient
        initialSchemes={schemes}
        initialSelectedId={params.scheme || ""}
      />
    </div>
  );
}
