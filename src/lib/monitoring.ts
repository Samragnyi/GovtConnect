import { redactSensitiveInfo } from "@/lib/crypto";
import { getEnvironmentPosture } from "@/lib/env";
import {
  getPerformanceMetricsSummary,
  insertMonitoringEvent,
  listMonitoringEvents,
  recordAnalyticsEvent,
} from "@/lib/db";

const ALLOWED_ANALYTICS_EVENTS = new Set([
  "page_view",
  "scheme_view",
  "eligibility_check",
  "document_checklist_toggle",
  "portal_click",
  "feedback_submit",
  "state_explore",
  "service_search",
]);

function sanitizeContext(
  raw: Record<string, unknown> | undefined
): Record<string, unknown> {
  if (!raw || typeof raw !== "object") return {};
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const keyLower = k.toLowerCase();
    if (
      keyLower.includes("password") ||
      keyLower.includes("token") ||
      keyLower.includes("secret") ||
      keyLower.includes("email") ||
      keyLower.includes("phone") ||
      keyLower.includes("mobile") ||
      keyLower.includes("aadhaar") ||
      keyLower.includes("otp") ||
      keyLower.includes("authorization")
    ) {
      cleaned[k] = "[REDACTED]";
      continue;
    }
    if (typeof v === "string") {
      cleaned[k] = redactSensitiveInfo(v).slice(0, 200);
    } else if (typeof v === "number" || typeof v === "boolean") {
      cleaned[k] = v;
    }
  }
  return cleaned;
}

export function captureServerError(
  route: string,
  error: unknown,
  context?: Record<string, unknown>
): void {
  const rawMessage =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === "string"
      ? error
      : "Unexpected runtime error";

  const sanitizedMsg = redactSensitiveInfo(rawMessage);
  const sanitizedContext = sanitizeContext(context);

  insertMonitoringEvent({
    category: "error",
    severity: "error",
    route: redactSensitiveInfo(route),
    message: sanitizedMsg,
    context: sanitizedContext,
  });

  // Safe console output without user PII or secrets
  console.error(`[GovtConnect:Error] route=${route} msg=${sanitizedMsg}`);
}

export function capturePerformanceMetric(params: {
  route: string;
  metricName: string;
  valueMsOrScore: number;
  context?: Record<string, unknown>;
}): void {
  if (!Number.isFinite(params.valueMsOrScore) || params.valueMsOrScore < 0) {
    return;
  }
  insertMonitoringEvent({
    category: "performance",
    severity:
      params.metricName === "LCP" && params.valueMsOrScore > 4000
        ? "warn"
        : "info",
    route: redactSensitiveInfo(params.route),
    metric_name: params.metricName.slice(0, 40),
    metric_value: Math.round(params.valueMsOrScore * 100) / 100,
    message: `${params.metricName}=${params.valueMsOrScore}`,
    context: sanitizeContext(params.context),
  });
}

export function captureSafeAnalyticsEvent(
  eventType: string,
  metadata?: Record<string, unknown>
): void {
  const posture = getEnvironmentPosture();
  if (!posture.analyticsEnabled) return;
  const safeType = ALLOWED_ANALYTICS_EVENTS.has(eventType)
    ? eventType
    : "custom_safe_event";
  recordAnalyticsEvent(safeType, sanitizeContext(metadata));
}

export function getTelemetryOverview() {
  return {
    summary: getPerformanceMetricsSummary(),
    recentEvents: listMonitoringEvents(30),
  };
}
