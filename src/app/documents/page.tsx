import type { Metadata } from "next";
import { listSchemes } from "@/lib/db";
import { DocumentAssistantClient } from "@/components/DocumentAssistantClient";
import { DocumentAssistantHeader } from "@/components/DocumentAssistantHeader";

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
      <DocumentAssistantHeader />

      <DocumentAssistantClient
        initialSchemes={schemes}
        initialSelectedId={params.scheme || ""}
      />
    </div>
  );
}
