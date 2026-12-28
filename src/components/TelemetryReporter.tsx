"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function sendTelemetry(payload: Record<string, unknown>) {
  const dispatch = () => {
    try {
      const body = JSON.stringify(payload);
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([body], { type: "application/json" });
        navigator.sendBeacon("/api/telemetry", blob);
        return;
      }
      void fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      });
    } catch {
      // Non-blocking telemetry
    }
  };
  if (typeof window !== "undefined" && "requestIdleCallback" in window) {
    (
      window as Window & {
        requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
      }
    ).requestIdleCallback(dispatch, { timeout: 2500 });
    return;
  }
  setTimeout(dispatch, 800);
}

export function TelemetryReporter() {
  const pathname = usePathname() || "/";
  const lastTrackedPath = useRef<string | null>(null);
  const vitalsReported = useRef(false);

  // Track anonymized page views
  useEffect(() => {
    if (lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    sendTelemetry({
      kind: "analytics",
      eventType: "page_view",
      route: pathname,
    });
  }, [pathname]);

  // Report core navigation TTFB + LCP once per session + runtime error listeners
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!vitalsReported.current && typeof performance !== "undefined") {
      vitalsReported.current = true;
      const navEntries = performance.getEntriesByType("navigation");
      const nav = navEntries[0] as PerformanceNavigationTiming | undefined;
      if (nav && nav.responseStart > 0) {
        sendTelemetry({
          kind: "performance",
          route: pathname,
          metricName: "TTFB",
          value: Math.round(nav.responseStart - nav.requestStart),
        });
      }

      if ("PerformanceObserver" in window) {
        try {
          const lcpObserver = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const last = entries[entries.length - 1];
            if (last && last.startTime > 0) {
              sendTelemetry({
                kind: "performance",
                route: pathname,
                metricName: "LCP",
                value: Math.round(last.startTime),
              });
              lcpObserver.disconnect();
            }
          });
          lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });
        } catch {
          // Observer unsupported in this browser
        }
      }
    }

    function onWindowError(event: ErrorEvent) {
      if (!event.message) return;
      sendTelemetry({
        kind: "error",
        route: pathname,
        message: event.message.slice(0, 350),
        source: "window.onerror",
      });
    }

    function onUnhandledRejection(event: PromiseRejectionEvent) {
      const reason =
        event.reason instanceof Error
          ? event.reason.message
          : typeof event.reason === "string"
          ? event.reason
          : "Unhandled promise rejection";
      sendTelemetry({
        kind: "error",
        route: pathname,
        message: reason.slice(0, 350),
        source: "unhandledrejection",
      });
    }

    window.addEventListener("error", onWindowError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);
    return () => {
      window.removeEventListener("error", onWindowError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, [pathname]);

  return null;
}
