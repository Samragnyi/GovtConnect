import net from "node:net";
import {
  getDatabaseHealthCheck,
  listAppliedMigrations,
  listDiscoveryCategories,
  listFeedbackTickets,
  listLatestLinkHealthChecks,
  listMaintenanceRuns,
  listSchemes,
  listServiceCenters,
  recordLinkHealthCheck,
  recordMaintenanceRun,
  updateScheme,
  type LinkHealthCheckRecord,
} from "@/lib/db";
import { getEnvironmentPosture } from "@/lib/env";
import { captureServerError, getTelemetryOverview } from "@/lib/monitoring";
import type { Scheme } from "@/lib/types";

const STALE_VERIFICATION_DAYS = 90;

/**
 * Validates that an external URL uses http:/https: and does not point to
 * loopback, private networks, metadata services, or raw IP literals (SSRF guard).
 */
export function isSafePublicGovUrl(rawUrl: string): {
  safe: boolean;
  parsed?: URL;
  reason?: string;
} {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { safe: false, reason: "Unsupported URL scheme" };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "metadata.google.internal"
    ) {
      return { safe: false, reason: "Private or local hostname rejected" };
    }

    // Block raw IPv4 / IPv6 addresses to avoid private CIDR / metadata access
    if (net.isIP(host) !== 0 || host.startsWith("[")) {
      return { safe: false, reason: "Raw IP hostnames are not permitted" };
    }

    return { safe: true, parsed };
  } catch {
    return { safe: false, reason: "Malformed URL" };
  }
}

export async function probeSingleExternalUrl(params: {
  target_type: "scheme" | "service_center";
  target_id: string;
  target_name: string;
  url: string | null;
}): Promise<LinkHealthCheckRecord> {
  if (!params.url || !params.url.trim()) {
    return recordLinkHealthCheck({
      target_type: params.target_type,
      target_id: params.target_id,
      target_name: params.target_name,
      url: "(missing)",
      http_status: null,
      health_status: "missing_url",
      latency_ms: null,
      error_summary: "No official URL configured on record",
    });
  }

  const safety = isSafePublicGovUrl(params.url);
  if (!safety.safe || !safety.parsed) {
    return recordLinkHealthCheck({
      target_type: params.target_type,
      target_id: params.target_id,
      target_name: params.target_name,
      url: params.url.slice(0, 200),
      http_status: null,
      health_status: "blocked_unsafe",
      latency_ms: null,
      error_summary: safety.reason || "Unsafe URL rejected by SSRF guard",
    });
  }

  const start = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    let res = await fetch(safety.parsed.toString(), {
      method: "HEAD",
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "User-Agent": "GovtConnect-LinkHealthMonitor/1.0 (+citizen-verification)",
      },
    });

    if (res.status === 405 || res.status === 403) {
      res = await fetch(safety.parsed.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "GovtConnect-LinkHealthMonitor/1.0 (+citizen-verification)",
        },
      });
    }

    const latency = Date.now() - start;
    const isRedirect = res.status >= 300 && res.status < 400;
    const isOk = res.status >= 200 && res.status < 300;
    const healthStatus: LinkHealthCheckRecord["health_status"] = isOk
      ? "healthy"
      : isRedirect
      ? "redirect"
      : "broken";

    return recordLinkHealthCheck({
      target_type: params.target_type,
      target_id: params.target_id,
      target_name: params.target_name,
      url: safety.parsed.toString(),
      http_status: res.status,
      health_status: healthStatus,
      latency_ms: latency,
      error_summary:
        healthStatus === "broken" ? `HTTP ${res.status} returned by target` : null,
    });
  } catch (err) {
    const latency = Date.now() - start;
    const isAbort = err instanceof Error && err.name === "AbortError";
    return recordLinkHealthCheck({
      target_type: params.target_type,
      target_id: params.target_id,
      target_name: params.target_name,
      url: safety.parsed.toString(),
      http_status: null,
      health_status: isAbort ? "timeout" : "broken",
      latency_ms: latency,
      error_summary: isAbort
        ? "Request timed out after 4.5s"
        : "Network or TLS connection failure",
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function runOfficialLinksCheck(
  triggeredBy: string,
  maxTargets = 20
): Promise<{
  checked: number;
  healthy: number;
  redirect: number;
  broken: number;
  missingOrUnsafe: number;
  results: LinkHealthCheckRecord[];
}> {
  const schemes = listSchemes();
  const centers = listServiceCenters();

  const targets: Array<{
    target_type: "scheme" | "service_center";
    target_id: string;
    target_name: string;
    url: string | null;
  }> = [
    ...schemes.map((s) => ({
      target_type: "scheme" as const,
      target_id: s.scheme_id,
      target_name: s.name,
      url: s.official_url,
    })),
    ...centers.slice(0, 6).map((c) => ({
      target_type: "service_center" as const,
      target_id: c.id,
      target_name: c.name,
      url: c.official_url,
    })),
  ].slice(0, maxTargets);

  const results: LinkHealthCheckRecord[] = [];
  for (const t of targets) {
    const result = await probeSingleExternalUrl(t);
    results.push(result);
  }

  const healthy = results.filter((r) => r.health_status === "healthy").length;
  const redirect = results.filter((r) => r.health_status === "redirect").length;
  const broken = results.filter(
    (r) => r.health_status === "broken" || r.health_status === "timeout"
  ).length;
  const missingOrUnsafe = results.filter(
    (r) => r.health_status === "missing_url" || r.health_status === "blocked_unsafe"
  ).length;

  recordMaintenanceRun({
    run_type: "link_check",
    triggered_by: triggeredBy,
    status: broken > 0 ? "partial" : "completed",
    summary: {
      checked: results.length,
      healthy,
      redirect,
      broken,
      missingOrUnsafe,
    },
  });

  return {
    checked: results.length,
    healthy,
    redirect,
    broken,
    missingOrUnsafe,
    results,
  };
}

function parseLikelyDeadlineDate(deadlineText: string): Date | null {
  const clean = deadlineText.trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();
  if (
    lower.includes("ongoing") ||
    lower.includes("year-round") ||
    lower.includes("no fixed") ||
    lower.includes("unavailable") ||
    lower.includes("check official")
  ) {
    return null;
  }

  // ISO YYYY-MM-DD match
  const isoMatch = clean.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) {
    const d = new Date(`${isoMatch[1]}T23:59:59Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // Day Month Year e.g. 31 March 2026
  const dmyMatch = clean.match(
    /\b(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(20\d{2})\b/i
  );
  if (dmyMatch) {
    const parsed = new Date(`${dmyMatch[1]} ${dmyMatch[2]} ${dmyMatch[3]} 23:59:59 UTC`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

export interface CatalogMaintenanceIssue {
  scheme_id: string;
  slug: string;
  name: string;
  issueType:
    | "stale_verification"
    | "expired_deadline"
    | "missing_official_url"
    | "needs_review_status"
    | "open_user_report";
  severity: "high" | "medium" | "low";
  detail: string;
  last_verified_date: string | null;
  status: Scheme["status"];
}

export function analyzeCatalogMaintenance(): {
  totalSchemes: number;
  staleCount: number;
  expiredDeadlineCount: number;
  missingUrlCount: number;
  needsReviewCount: number;
  openFeedbackCount: number;
  issues: CatalogMaintenanceIssue[];
} {
  const schemes = listSchemes();
  const tickets = listFeedbackTickets().filter((t) => t.status !== "resolved");
  const now = new Date();
  const staleCutoffMs = STALE_VERIFICATION_DAYS * 24 * 60 * 60 * 1000;

  const issues: CatalogMaintenanceIssue[] = [];

  for (const s of schemes) {
    if (!s.official_url || !s.official_url.trim()) {
      issues.push({
        scheme_id: s.scheme_id,
        slug: s.slug,
        name: s.name,
        issueType: "missing_official_url",
        severity: "high",
        detail: "Official government portal URL is missing.",
        last_verified_date: s.last_verified_date,
        status: s.status,
      });
    }

    if (
      s.verification_status === "needs_review" ||
      s.verification_status === "unverified" ||
      s.status === "under_review"
    ) {
      issues.push({
        scheme_id: s.scheme_id,
        slug: s.slug,
        name: s.name,
        issueType: "needs_review_status",
        severity: "medium",
        detail: `Verification status is "${s.verification_status}" (${s.status}).`,
        last_verified_date: s.last_verified_date,
        status: s.status,
      });
    }

    if (!s.last_verified_date) {
      issues.push({
        scheme_id: s.scheme_id,
        slug: s.slug,
        name: s.name,
        issueType: "stale_verification",
        severity: "medium",
        detail: "No verification review date recorded yet.",
        last_verified_date: null,
        status: s.status,
      });
    } else {
      const reviewedAt = new Date(`${s.last_verified_date}T00:00:00Z`).getTime();
      if (!Number.isNaN(reviewedAt) && now.getTime() - reviewedAt > staleCutoffMs) {
        const ageDays = Math.floor((now.getTime() - reviewedAt) / (24 * 60 * 60 * 1000));
        issues.push({
          scheme_id: s.scheme_id,
          slug: s.slug,
          name: s.name,
          issueType: "stale_verification",
          severity: "medium",
          detail: `Last reviewed ${ageDays} days ago (exceeds ${STALE_VERIFICATION_DAYS}-day SLA).`,
          last_verified_date: s.last_verified_date,
          status: s.status,
        });
      }
    }

    const parsedDeadline = parseLikelyDeadlineDate(s.deadline);
    if (parsedDeadline && parsedDeadline.getTime() < now.getTime() && s.status !== "closed") {
      issues.push({
        scheme_id: s.scheme_id,
        slug: s.slug,
        name: s.name,
        issueType: "expired_deadline",
        severity: "high",
        detail: `Deadline "${s.deadline}" has passed while scheme status is "${s.status}".`,
        last_verified_date: s.last_verified_date,
        status: s.status,
      });
    }

    const matchingTickets = tickets.filter((t) => t.scheme_id === s.scheme_id);
    if (matchingTickets.length > 0) {
      issues.push({
        scheme_id: s.scheme_id,
        slug: s.slug,
        name: s.name,
        issueType: "open_user_report",
        severity: "high",
        detail: `${matchingTickets.length} open user feedback/correction report(s) pending review.`,
        last_verified_date: s.last_verified_date,
        status: s.status,
      });
    }
  }

  return {
    totalSchemes: schemes.length,
    staleCount: issues.filter((i) => i.issueType === "stale_verification").length,
    expiredDeadlineCount: issues.filter((i) => i.issueType === "expired_deadline").length,
    missingUrlCount: issues.filter((i) => i.issueType === "missing_official_url").length,
    needsReviewCount: issues.filter((i) => i.issueType === "needs_review_status").length,
    openFeedbackCount: tickets.length,
    issues,
  };
}

export function runCatalogMaintenanceAudit(triggeredBy: string) {
  const audit = analyzeCatalogMaintenance();
  recordMaintenanceRun({
    run_type: "catalog_audit",
    triggered_by: triggeredBy,
    status: "completed",
    summary: {
      totalSchemes: audit.totalSchemes,
      issuesDetected: audit.issues.length,
      expiredDeadlineCount: audit.expiredDeadlineCount,
      staleCount: audit.staleCount,
      openFeedbackCount: audit.openFeedbackCount,
    },
  });
  return audit;
}

export function flagSchemeNeedsReview(schemeId: string): Scheme | null {
  return updateScheme(schemeId, {
    verification_status: "needs_review",
    status: "under_review",
  });
}

/**
 * Generates a sanitized public-data catalog & configuration backup snapshot.
 * Explicitly excludes all user PII, sessions, auth challenges, and secrets.
 */
export function buildSanitizedCatalogBackup(triggeredBy: string) {
  const schemes = listSchemes();
  const categories = listDiscoveryCategories(true);
  const serviceCenters = listServiceCenters();
  const migrations = listAppliedMigrations();

  recordMaintenanceRun({
    run_type: "backup_export",
    triggered_by: triggeredBy,
    status: "completed",
    summary: {
      schemesExported: schemes.length,
      categoriesExported: categories.length,
      serviceCentersExported: serviceCenters.length,
    },
  });

  return {
    exportedAt: new Date().toISOString(),
    backupType: "sanitized_catalog_snapshot",
    containsPii: false,
    latestMigration: migrations[migrations.length - 1]?.version || null,
    counts: {
      schemes: schemes.length,
      categories: categories.length,
      serviceCenters: serviceCenters.length,
    },
    schemes,
    categories,
    serviceCenters,
  };
}

export function getFullMaintenanceDashboardData() {
  try {
    const posture = getEnvironmentPosture();
    const dbHealth = getDatabaseHealthCheck();
    const migrations = listAppliedMigrations();
    const catalogAudit = analyzeCatalogMaintenance();
    const latestLinkChecks = listLatestLinkHealthChecks();
    const telemetry = getTelemetryOverview();
    const maintenanceRuns = listMaintenanceRuns(12);
    const tickets = listFeedbackTickets();

    return {
      posture,
      dbHealth,
      migrations,
      catalogAudit,
      latestLinkChecks,
      telemetry,
      maintenanceRuns,
      brokenLinkTickets: tickets.filter((t) => t.ticket_type === "broken_link"),
      correctionTickets: tickets.filter((t) => t.ticket_type === "scheme_correction"),
    };
  } catch (err) {
    captureServerError("/api/admin/maintenance", err);
    throw err;
  }
}
