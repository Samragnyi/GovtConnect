import { notFound } from "next/navigation";
import {
  getSchemeBySlugOrId,
  listSchemes,
  listServiceCenters,
  listVerificationLogs,
} from "@/lib/db";
import { getSchemeSupplementalDetails } from "@/lib/scheme-details";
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

  const allSchemes = listSchemes();
  const verificationLogs = listVerificationLogs(scheme.scheme_id);
  const allCenters = listServiceCenters();
  const details = getSchemeSupplementalDetails(scheme);

  return (
    <SchemeDetailClient
      initialScheme={scheme}
      allSchemes={allSchemes}
      verificationLogs={verificationLogs}
      allCenters={allCenters}
      initialDetails={details}
    />
  );
}
