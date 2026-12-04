import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import {
  getAdminAnalytics,
  listFeedbackTickets,
  listSchemes,
  listVerificationLogs,
} from "@/lib/db";

export async function GET() {
  const auth = await requireApiUser(["admin", "verifier"]);
  if ("errorResponse" in auth) return auth.errorResponse;

  return NextResponse.json({
    analytics: getAdminAnalytics(),
    schemes: listSchemes(),
    tickets: listFeedbackTickets(),
    verificationLogs: listVerificationLogs(),
  });
}
