import crypto from "node:crypto";

export type AppEnvironment = "development" | "staging" | "production";

export function getAppEnvironment(): AppEnvironment {
  const raw = (
    process.env.APP_ENV ||
    process.env.NEXT_PUBLIC_APP_ENV ||
    process.env.VERCEL_ENV ||
    process.env.NODE_ENV ||
    "development"
  )
    .trim()
    .toLowerCase();

  if (raw === "production" || raw === "prod") return "production";
  if (raw === "staging" || raw === "preview") return "staging";
  return "development";
}

export function isProductionDeployment(): boolean {
  return getAppEnvironment() === "production";
}

export function getConfiguredSiteUrl(): string {
  const raw = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000"
  ).trim();

  try {
    const parsed = new URL(raw);
    return parsed.origin;
  } catch {
    return "http://localhost:3000";
  }
}

export interface EnvironmentPostureSummary {
  environment: AppEnvironment;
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
}

/**
 * Computes non-sensitive boolean posture metrics for deployment diagnostics.
 * Never returns raw secrets, DSNs, connection strings, or API keys.
 */
export function getEnvironmentPosture(): EnvironmentPostureSummary {
  const environment = getAppEnvironment();
  const siteUrl = getConfiguredSiteUrl();
  const secret = process.env.GOVTCONNECT_SECRET || "";
  const supabaseConfigured = Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY
  );
  const postgresDirectConfigured = Boolean(process.env.DATABASE_URL);
  const externalOtpGatewayConfigured = Boolean(
    process.env.SMTP_HOST || process.env.SMS_GATEWAY_URL
  );
  const errorMonitoringConfigured = Boolean(
    process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN
  );
  const cronSecretConfigured = Boolean(
    process.env.CRON_SECRET && process.env.CRON_SECRET.length >= 16
  );

  return {
    environment,
    siteUrl,
    httpsEnforced: siteUrl.startsWith("https://") || environment === "production",
    secretConfigured: secret.length > 0,
    secretStrong: secret.length >= 32,
    supabaseConfigured,
    postgresDirectConfigured,
    externalOtpGatewayConfigured,
    errorMonitoringConfigured,
    analyticsEnabled: process.env.ANALYTICS_ENABLED !== "false",
    cronSecretConfigured,
    aiAssistantConfigured: Boolean(
      process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY
    ),
    demoOtpPreviewAllowed:
      environment !== "production" ||
      process.env.ALLOW_DEMO_OTP_PREVIEW === "true",
  };
}

/**
 * Constant-time token check for scheduled cron jobs.
 */
export function verifyCronAuthorization(authHeader: string | null): boolean {
  const configured = process.env.CRON_SECRET;
  if (!configured || configured.length < 16) {
    return false;
  }
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }
  const provided = authHeader.slice("Bearer ".length).trim();
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(configured, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
