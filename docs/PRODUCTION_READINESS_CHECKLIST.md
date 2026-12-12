# GovtConnect Production Readiness Checklist

Complete and verify every item below in **Staging** before promoting **Production** traffic to `main`.

## Infrastructure & Database
- [ ] Vercel (or standalone container host) configured with Node.js 22 and `bom1` (Mumbai) primary region.
- [ ] Dedicated Production Supabase PostgreSQL project created in `ap-south-1` (separate from Staging & Dev).
- [ ] Migrations `0001`, `0002`, and `0003` applied cleanly (`SELECT * FROM schema_migrations`).
- [ ] Row-Level Security policies (`database/rls-policies.sql`) enabled and verified on all tables.
- [ ] Automated daily backups + Point-in-Time Recovery (PITR) enabled on Production Supabase.
- [ ] Staging backup-and-restore / rollback drill tested (`database/rollbacks/`).

## Environment Variables & Secrets
- [ ] `APP_ENV=production` and `NEXT_PUBLIC_APP_ENV=production` set in host environment.
- [ ] `GOVTCONNECT_SECRET` generated (`openssl rand -hex 32`, >= 32 chars) and set server-side only.
- [ ] `DATABASE_URL` (pooler + `?sslmode=require`) and `DIRECT_URL` configured server-side only.
- [ ] `CRON_SECRET` (>= 16 chars) configured and verified against `/api/cron/maintenance`.
- [ ] Zero secrets hardcoded in source code, `.env.example`, client bundles (`NEXT_PUBLIC_*`), or telemetry logs.

## Authentication & Security
- [ ] `ALLOW_DEMO_OTP_PREVIEW=false` in Production; real SMTP/SMS gateway configured for OTPs.
- [ ] Evaluation demo accounts removed or disabled in Production; Admin/Verifier RBAC accounts provisioned securely.
- [ ] Cookies confirmed `HttpOnly; Secure; SameSite=None; Partitioned` over HTTPS.
- [ ] Same-origin CSRF check active on authenticated mutations (`verifySameOriginMutation`).
- [ ] Security headers verified (`Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- [ ] No Aadhaar, PAN, OTP, or bank credential inputs collected anywhere in browsing/eligibility/assistant flows.

## Domain, HTTPS & Monitoring
- [ ] Custom domain (`govtconnect.in`) DNS records configured and TLS certificate active.
- [ ] HTTP -> HTTPS redirect enforced.
- [ ] `/api/health` returning HTTP `200` and monitored every 60s by external uptime monitor.
- [ ] `SENTRY_DSN` configured for server error alerting; `TelemetryReporter` Web Vitals (`TTFB`, `LCP`) verified.
- [ ] Daily cron sweep (`0 2 * * *` -> `/api/cron/maintenance`) scheduled and tested.

## Content Accuracy & Maintenance Readiness
- [ ] Initial official link probe executed (`Admin -> Maintenance & Links -> Probe Official Portal Links`).
- [ ] Expired deadlines & stale verification dates audited; `is_demonstration_data` / `verification_status` badges accurate.
- [ ] Feedback & scheme-correction queue (`/support` -> `/admin`) assigned to content verifier rotation.
