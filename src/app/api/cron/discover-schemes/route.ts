import { NextResponse } from "next/server";
import { verifyCronAuthorization } from "@/lib/env";
import { runAutoSchemeDiscovery } from "@/lib/scheme-auto-updater";
import { captureServerError } from "@/lib/monitoring";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!verifyCronAuthorization(request.headers.get("authorization"))) {
    return NextResponse.json(
      { error: "Unauthorized cron invocation." },
      { status: 401 }
    );
  }

  try {
    const result = await runAutoSchemeDiscovery({
      force: true,
      triggeredBy: "cron:discover_schemes",
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 502 });
  } catch (err) {
    captureServerError("/api/cron/discover-schemes", err);
    return NextResponse.json(
      { error: "Automatic scheme discovery failed." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}
