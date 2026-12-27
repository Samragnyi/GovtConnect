import { NextResponse } from "next/server";
import { verifyCronAuthorization } from "@/lib/env";
import { recordMaintenanceRun } from "@/lib/db";
import {
  runCatalogMaintenanceAudit,
  runOfficialLinksCheck,
} from "@/lib/maintenance";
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
    const audit = runCatalogMaintenanceAudit("cron:scheduled_sweep");
    const links = await runOfficialLinksCheck("cron:scheduled_sweep", 25);
    const discovery = await runAutoSchemeDiscovery({
      force: true,
      triggeredBy: "cron:scheduled_sweep",
    });

    recordMaintenanceRun({
      run_type: "cron_sweep",
      triggered_by: "cron:scheduled_sweep",
      status: links.broken > 0 || !discovery.ok ? "partial" : "completed",
      summary: {
        linksChecked: links.checked,
        brokenLinks: links.broken,
        catalogIssues: audit.issues.length,
        expiredDeadlines: audit.expiredDeadlineCount,
        autoAddedSchemes: discovery.addedCount,
      },
    });

    return NextResponse.json({
      ok: true,
      timestamp: new Date().toISOString(),
      audit: {
        totalSchemes: audit.totalSchemes,
        issuesDetected: audit.issues.length,
        expiredDeadlineCount: audit.expiredDeadlineCount,
        staleCount: audit.staleCount,
      },
      links: {
        checked: links.checked,
        healthy: links.healthy,
        redirect: links.redirect,
        broken: links.broken,
      },
      autoDiscovery: {
        status: discovery.status,
        addedCount: discovery.addedCount,
        skippedDuplicates: discovery.skippedDuplicates,
      },
    });
  } catch (err) {
    captureServerError("/api/cron/maintenance", err);
    return NextResponse.json(
      { error: "Scheduled maintenance sweep failed." },
      { status: 500 }
    );
  }
}
