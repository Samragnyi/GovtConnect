import { NextResponse } from "next/server";
import { z } from "zod";
import {
  capturePerformanceMetric,
  captureSafeAnalyticsEvent,
  captureServerError,
} from "@/lib/monitoring";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const telemetrySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("performance"),
    route: z.string().trim().min(1).max(120),
    metricName: z.enum(["TTFB", "FCP", "LCP", "CLS", "INP", "API_LATENCY"]),
    value: z.number().min(0).max(120000),
  }),
  z.object({
    kind: z.literal("error"),
    route: z.string().trim().min(1).max(120),
    message: z.string().trim().min(1).max(500),
    source: z.string().trim().max(120).optional(),
  }),
  z.object({
    kind: z.literal("analytics"),
    eventType: z.enum([
      "page_view",
      "scheme_view",
      "eligibility_check",
      "document_checklist_toggle",
      "portal_click",
      "feedback_submit",
      "state_explore",
      "service_search",
    ]),
    route: z.string().trim().min(1).max(120),
    label: z.string().trim().max(80).optional(),
  }),
]);

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit({
      key: `telemetry:${ip}`,
      limit: 90,
      windowMs: 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: "Rate limit exceeded" },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = telemetrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid telemetry payload" },
        { status: 400 }
      );
    }

    const payload = parsed.data;
    if (payload.kind === "performance") {
      capturePerformanceMetric({
        route: payload.route,
        metricName: payload.metricName,
        valueMsOrScore: payload.value,
      });
    } else if (payload.kind === "error") {
      captureServerError(payload.route, payload.message, {
        source: payload.source || "browser_client",
      });
    } else {
      captureSafeAnalyticsEvent(payload.eventType, {
        route: payload.route,
        label: payload.label,
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
