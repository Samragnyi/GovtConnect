"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Globe,
  Link2Off,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface MaintenanceDashboardPayload {
  posture: {
    environment: string;
    siteUrl: string;
    httpsEnforced: boolean;
    secretConfigured: boolean;
    secretStrong: boolean;
    supabaseConfigured: boolean;
    postgresDirectConfigured: boolean;
    externalOtpGatewayConfigured: boolean;
    errorMonitoringConfigured: boolean;
    analyticsEnabled: boolean;
    cronSecretConfigured: boolean;
    aiAssistantConfigured: boolean;
    demoOtpPreviewAllowed: boolean;
  };
  dbHealth: {
    ok: boolean;
    engine: string;
    latencyMs: number;
    latestMigration: string | null;
    schemeCount: number;
    serviceCenterCount: number;
  };
  migrations: Array<{
    version: string;
    description: string;
    applied_at: string;
  }>;
  catalogAudit: {
    totalSchemes: number;
    staleCount: number;
    expiredDeadlineCount: number;
    missingUrlCount: number;
    needsReviewCount: number;
    openFeedbackCount: number;
    issues: Array<{
      scheme_id: string;
      slug: string;
      name: string;
      issueType: string;
      severity: "high" | "medium" | "low";
      detail: string;
      last_verified_date: string | null;
      status: string;
    }>;
  };
  latestLinkChecks: Array<{
    id: string;
    target_type: string;
    target_id: string;
    target_name: string;
    url: string;
    http_status: number | null;
    health_status: string;
    latency_ms: number | null;
    error_summary: string | null;
    checked_at: string;
  }>;
  telemetry: {
    summary: {
      metrics: Array<{
        name: string;
        samples: number;
        avgValue: number;
        maxValue: number;
      }>;
      errorCount24h: number;
    };
    recentEvents: Array<{
      id: number;
      category: string;
      severity: string;
      route: string;
      metric_name: string | null;
      metric_value: number | null;
      message: string;
      created_at: string;
    }>;
  };
  maintenanceRuns: Array<{
    id: string;
    run_type: string;
    triggered_by: string;
    summary: Record<string, unknown>;
    status: string;
    created_at: string;
  }>;
}

export function AdminMaintenancePanel({
  mode,
}: {
  mode: "maintenance" | "deploy";
}) {
  const { notify } = useApp();
  const [data, setData] = useState<MaintenanceDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const loadDiagnostics = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/maintenance", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as MaintenanceDashboardPayload;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/admin/maintenance", { cache: "no-store" });
        if (res.ok && active) {
          const json = (await res.json()) as MaintenanceDashboardPayload;
          setData(json);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  async function runAction(
    action:
      | "run_link_check"
      | "run_catalog_audit"
      | "flag_scheme_review"
      | "export_catalog_backup",
    extra?: Record<string, unknown>
  ) {
    setBusyAction(action);
    try {
      const res = await fetch("/api/admin/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Maintenance action failed.", "error");
        return;
      }

      if (action === "run_link_check") {
        notify(
          `Checked ${json.result.checked} government links: ${json.result.healthy} healthy, ${json.result.redirect} redirects, ${json.result.broken} broken.`,
          json.result.broken > 0 ? "info" : "success"
        );
      } else if (action === "run_catalog_audit") {
        notify(
          `Catalog audit finished: ${json.audit.issues.length} item(s) flagged for review.`,
          "success"
        );
      } else if (action === "flag_scheme_review") {
        notify("Scheme status set to under_review.", "success");
      } else if (action === "export_catalog_backup") {
        const blob = new Blob([JSON.stringify(json.backup, null, 2)], {
          type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `govtconnect-catalog-backup-${new Date()
          .toISOString()
          .slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
        notify("Sanitized catalog backup downloaded (zero PII included).", "success");
      }

      await loadDiagnostics();
    } finally {
      setBusyAction(null);
    }
  }

  if (loading || !data) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Loading operational telemetry and maintenance diagnostics...
      </div>
    );
  }

  if (mode === "maintenance") {
    const brokenLinksCount = data.latestLinkChecks.filter(
      (l) => l.health_status === "broken" || l.health_status === "timeout"
    ).length;

    return (
      <div className="space-y-6">
        {/* Maintenance Action Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#0F2744] flex items-center gap-2">
              <Link2Off className="h-5 w-5 text-[#1D4ED8]" />
              Broken Links, Deadlines &amp; Catalog Freshness Operations
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Scan official government URLs with SSRF safeguards, detect expired deadlines or stale 90-day verification reviews, and act on citizen correction tickets.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => runAction("run_catalog_audit")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  busyAction === "run_catalog_audit" ? "animate-spin" : ""
                }`}
              />
              Run Deadline &amp; Freshness Audit
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => runAction("run_link_check", { maxTargets: 12 })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2744] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16365D] cursor-pointer disabled:opacity-50"
            >
              <Globe className="h-3.5 w-3.5" />
              {busyAction === "run_link_check"
                ? "Checking Links..."
                : "Probe Official Portal Links"}
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Expired Deadlines</p>
            <p className="text-2xl font-bold text-[#0F2744] mt-1">
              {data.catalogAudit.expiredDeadlineCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Stale (&gt;90 Days)</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">
              {data.catalogAudit.staleCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Broken / Timed Out Links</p>
            <p className="text-2xl font-bold text-red-700 mt-1">
              {brokenLinksCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Missing Portal URLs</p>
            <p className="text-2xl font-bold text-[#0F2744] mt-1">
              {data.catalogAudit.missingUrlCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Open Citizen Reports</p>
            <p className="text-2xl font-bold text-[#1D4ED8] mt-1">
              {data.catalogAudit.openFeedbackCount}
            </p>
          </div>
        </div>

        {/* Catalog Audit Issues */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0F2744] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Schemes Flagged for Maintenance ({data.catalogAudit.issues.length})
            </h3>
            <span className="text-xs text-slate-500">
              Total catalog records: {data.catalogAudit.totalSchemes}
            </span>
          </div>

          {data.catalogAudit.issues.length === 0 ? (
            <p className="text-xs text-emerald-700 font-medium">
              All schemes pass current deadline, verification-age, and URL completeness checks.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.catalogAudit.issues.map((issue, i) => (
                <div
                  key={`${issue.scheme_id}-${issue.issueType}-${i}`}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 font-semibold uppercase text-[10px] ${
                          issue.severity === "high"
                            ? "bg-red-50 text-red-800 border border-red-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {issue.issueType.replace(/_/g, " ")}
                      </span>
                      <Link
                        href={`/schemes/${issue.slug}`}
                        className="font-bold text-[#0F2744] hover:text-[#1D4ED8]"
                      >
                        {issue.name}
                      </Link>
                      <span className="font-mono text-slate-400">
                        {issue.scheme_id}
                      </span>
                    </div>
                    <p className="text-slate-600">{issue.detail}</p>
                  </div>

                  {issue.status !== "under_review" && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runAction("flag_scheme_review", {
                          scheme_id: issue.scheme_id,
                        })
                      }
                      className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer shrink-0"
                    >
                      Mark Under Review
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Link Check Results Table */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-sm">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0F2744]">
              Latest Official Portal Link Health Checks
            </h3>
            <span className="text-xs text-slate-500">
              {data.latestLinkChecks.length} checked targets stored
            </span>
          </div>
          {data.latestLinkChecks.length === 0 ? (
            <p className="p-5 text-xs text-slate-500">
              No link checks recorded yet. Click &ldquo;Probe Official Portal Links&rdquo; above to verify external `.gov.in` endpoints.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F9FF] border-b border-slate-200">
                <tr>
                  <th className="p-3 font-bold text-[#0F2744]">Target</th>
                  <th className="p-3 font-bold text-[#0F2744]">Portal URL</th>
                  <th className="p-3 font-bold text-[#0F2744]">Status</th>
                  <th className="p-3 font-bold text-[#0F2744]">Latency</th>
                  <th className="p-3 font-bold text-[#0F2744]">Checked At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.latestLinkChecks.map((check) => (
                  <tr key={check.id}>
                    <td className="p-3 font-semibold text-[#0F2744]">
                      {check.target_name}
                      <p className="font-mono text-[10px] text-slate-400">
                        {check.target_id}
                      </p>
                    </td>
                    <td className="p-3 text-slate-600 max-w-xs truncate">
                      {check.url !== "(missing)" ? (
                        <a
                          href={check.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                        >
                          {check.url}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-amber-700">Missing URL</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded-md px-2 py-0.5 font-semibold uppercase text-[10px] ${
                          check.health_status === "healthy" ||
                          check.health_status === "redirect"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-red-50 text-red-800 border border-red-200"
                        }`}
                      >
                        {check.health_status}
                        {check.http_status ? ` (${check.http_status})` : ""}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-slate-600">
                      {check.latency_ms !== null ? `${check.latency_ms} ms` : "—"}
                    </td>
                    <td className="p-3 text-slate-500">
                      {new Date(check.checked_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  // mode === "deploy"
  const readinessItems: Array<{
    id: string;
    label: string;
    autoPassed?: boolean;
    detail: string;
  }> = [
    {
      id: "hosting",
      label: "Hosting configured (Vercel or standalone Node container)",
      autoPassed: true,
      detail: "next.config.ts standalone output + vercel.json headers & daily cron configured",
    },
    {
      id: "supabase",
      label: "Supabase PostgreSQL connection & SSL configured",
      autoPassed: data.posture.supabaseConfigured || data.posture.postgresDirectConfigured,
      detail: data.posture.postgresDirectConfigured
        ? "DATABASE_URL configured for PostgreSQL"
        : "Using local SQLite fallback; set DATABASE_URL + SUPABASE_URL in Staging/Production",
    },
    {
      id: "migrations",
      label: "Versioned SQL migrations & rollback scripts verified",
      autoPassed: data.migrations.length >= 3,
      detail: `Latest applied migration: ${data.dbHealth.latestMigration || "None"}`,
    },
    {
      id: "secrets",
      label: "Strong GOVTCONNECT_SECRET (>= 32 chars) configured on server",
      autoPassed: data.posture.secretStrong,
      detail: data.posture.secretStrong
        ? "Server-side signing and AES-256-GCM encryption secret active"
        : "Set GOVTCONNECT_SECRET in host secret manager before public launch",
    },
    {
      id: "https",
      label: "Custom domain, TLS/HTTPS, and HSTS active",
      autoPassed: data.posture.httpsEnforced,
      detail: `Configured origin: ${data.posture.siteUrl}`,
    },
    {
      id: "otp",
      label: "Production Email/SMS OTP gateway active (preview mode disabled)",
      autoPassed:
        data.posture.externalOtpGatewayConfigured &&
        !data.posture.demoOtpPreviewAllowed,
      detail: data.posture.externalOtpGatewayConfigured
        ? "External messaging gateway configured"
        : "Configure SMTP_HOST / SMS_GATEWAY_URL and set ALLOW_DEMO_OTP_PREVIEW=false in Production",
    },
    {
      id: "monitoring",
      label: "Error tracking, Web Vitals performance telemetry, and daily cron active",
      autoPassed: data.posture.cronSecretConfigured,
      detail: data.posture.cronSecretConfigured
        ? "CRON_SECRET configured; /api/health & /api/telemetry active"
        : "Configure CRON_SECRET and optional SENTRY_DSN for production alerts",
    },
    {
      id: "backups",
      label: "Automated Supabase PITR / daily pg_dump backups verified with restore drill",
      detail: "Confirm daily backup schedule and test rollback/restore in Staging",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Environment & Infrastructure Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Active Environment
            </span>
            <Server className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <p className="text-2xl font-bold uppercase text-[#0F2744]">
            {data.posture.environment}
          </p>
          <p className="text-xs text-slate-600 truncate">
            Origin: {data.posture.siteUrl}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Database &amp; Migrations
            </span>
            <Database className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-bold text-[#0F2744]">
            {data.dbHealth.engine.toUpperCase()} ({data.dbHealth.latencyMs}ms)
          </p>
          <p className="text-xs font-mono text-slate-600 truncate">
            {data.dbHealth.latestMigration || "No migrations recorded"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Sanitized Catalog Backup
            </span>
            <Lock className="h-4 w-4 text-[#0F2744]" />
          </div>
          <p className="text-xs text-slate-600">
            Export schemes, categories, and service centres without user PII or secrets.
          </p>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction("export_catalog_backup")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export Backup JSON
          </button>
        </div>
      </div>

      {/* Production Readiness Checklist */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F2744] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#1D4ED8]" />
              Production Readiness Checklist
            </h2>
            <p className="text-xs text-slate-600">
              Combines live server environment checks with pre-launch operational sign-off items. Zero secret values are displayed.
            </p>
          </div>
          <Link
            href="/api/health"
            target="_blank"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
          >
            Inspect /api/health <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {readinessItems.map((item) => {
            const passed =
              item.autoPassed !== undefined
                ? item.autoPassed
                : Boolean(checkedItems[item.id]);
            return (
              <div
                key={item.id}
                className="py-3 flex items-start justify-between gap-4 text-xs"
              >
                <div className="flex items-start gap-3">
                  {item.autoPassed !== undefined ? (
                    <CheckCircle2
                      className={`h-4 w-4 mt-0.5 shrink-0 ${
                        passed ? "text-emerald-700" : "text-amber-500"
                      }`}
                    />
                  ) : (
                    <input
                      type="checkbox"
                      checked={Boolean(checkedItems[item.id])}
                      onChange={(e) =>
                        setCheckedItems((prev) => ({
                          ...prev,
                          [item.id]: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-300"
                    />
                  )}
                  <div>
                    <p className="font-semibold text-[#0F2744]">{item.label}</p>
                    <p className="text-slate-600 mt-0.5">{item.detail}</p>
                  </div>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase shrink-0 ${
                    passed
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-amber-50 text-amber-800 border border-amber-200"
                  }`}
                >
                  {passed ? "Ready" : "Pending Config"}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Performance & Error Monitoring */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0F2744] flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#1D4ED8]" />
              Performance &amp; Web Vitals Telemetry
            </h3>
            <span className="text-xs font-mono text-slate-500">
              24h Errors: {data.telemetry.summary.errorCount24h}
            </span>
          </div>

          {data.telemetry.summary.metrics.length === 0 ? (
            <p className="text-xs text-slate-500">
              Performance samples appear automatically as pages load and report TTFB / LCP metrics.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {data.telemetry.summary.metrics.map((m) => (
                <div
                  key={m.name}
                  className="flex items-center justify-between border-b border-slate-100 pb-2"
                >
                  <span className="font-mono font-semibold text-[#0F2744]">
                    {m.name} ({m.samples} samples)
                  </span>
                  <span className="font-mono text-slate-600">
                    Avg: {m.avgValue} ms · Max: {m.maxValue} ms
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-base font-bold text-[#0F2744]">
            Recent Maintenance Runs &amp; Telemetry Log (PII-Redacted)
          </h3>
          <div className="space-y-2 text-xs max-h-64 overflow-y-auto">
            {data.maintenanceRuns.map((run) => (
              <div
                key={run.id}
                className="rounded-lg border border-slate-100 bg-[#F8FBFF] p-3 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold text-[#0F2744] uppercase">
                    {run.run_type.replace(/_/g, " ")}
                  </span>
                  <p className="text-slate-600">By {run.triggered_by}</p>
                </div>
                <div className="text-right">
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-800">
                    {run.status}
                  </span>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {new Date(run.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
            {data.telemetry.recentEvents.slice(0, 6).map((ev) => (
              <div
                key={ev.id}
                className="rounded-lg border border-slate-100 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="font-mono text-[11px] text-[#1D4ED8]">
                    [{ev.category}] {ev.route}
                  </span>
                  <p className="text-slate-600 truncate">{ev.message}</p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {new Date(ev.created_at).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
