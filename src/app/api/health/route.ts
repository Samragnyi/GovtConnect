import { NextResponse } from "next/server";
import { getDatabaseHealthCheck } from "@/lib/db";
import { getEnvironmentPosture } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDatabaseHealthCheck();
    const posture = getEnvironmentPosture();
    const mem = process.memoryUsage();

    return NextResponse.json(
      {
        status: db.ok ? "healthy" : "degraded",
        service: "GovtConnect",
        timestamp: new Date().toISOString(),
        environment: posture.environment,
        database: {
          connected: db.ok,
          engine: db.engine,
          latencyMs: db.latencyMs,
          latestMigration: db.latestMigration,
          catalogSchemes: db.schemeCount,
          serviceCenters: db.serviceCenterCount,
        },
        security: {
          httpsEnforced: posture.httpsEnforced,
          signingSecretConfigured: posture.secretConfigured,
          errorMonitoringConfigured: posture.errorMonitoringConfigured,
          analyticsEnabled: posture.analyticsEnabled,
        },
        runtime: {
          uptimeSeconds: Math.round(process.uptime()),
          rssMb: Math.round(mem.rss / (1024 * 1024)),
          heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
        },
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        status: "unhealthy",
        service: "GovtConnect",
        timestamp: new Date().toISOString(),
        error: "Database health check failed.",
      },
      { status: 503 }
    );
  }
}
