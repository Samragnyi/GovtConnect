import { notFound } from "next/navigation";
import {
  getSchemeBySlugOrId,
  listSchemes,
  listServiceCenters,
  listVerificationLogs,
} from "@/lib/db";
import { getRelatedSchemes, getSchemeSupplementalDetails } from "@/lib/scheme-details";
import { SchemeDetailClient } from "@/components/SchemeDetailClient";

export const dynamic = "force-dynamic";

export default async function SchemeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const scheme = getSchemeBySlugOrId(slug);
  if (!scheme) notFound();

  const relatedSchemes = getRelatedSchemes(scheme, listSchemes(), 3);
  const verificationLogs = listVerificationLogs(scheme.scheme_id);
  const details = getSchemeSupplementalDetails(scheme);

  return (
    <SchemeDetailClient
      initialScheme={scheme}
      allSchemes={relatedSchemes}
      verificationLogs={verificationLogs}
      allCenters={listServiceCenters()}
      initialDetails={details}
    />
  );
}
