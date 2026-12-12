# GovtConnect Production Deployment Guide

This guide covers deploying **GovtConnect** across **Development**, **Staging**, and **Production** environments using **Vercel** (or standalone Node.js container hosting) and **Supabase PostgreSQL**.

---

## 1. Environment Architecture

| Environment | Purpose | Branch | Database | Domain |
| :--- | :--- | :--- | :--- | :--- |
| **Development** | Local feature work & E2E testing | `feature/*` | Local SQLite (`data/govtconnect.db`) or Dev Supabase | `http://localhost:3000` |
| **Staging** | Pre-release QA, migration dry runs, UAT | `staging` | Isolated Staging Supabase project | `https://staging.govtconnect.in` |
| **Production** | Live public citizen traffic | `main` | Dedicated Production Supabase project (Mumbai `ap-south-1`) | `https://govtconnect.in` |

> **Security Rule:** Staging and Production must never share databases, `GOVTCONNECT_SECRET` signing keys, `CRON_SECRET` tokens, or Supabase Service Role keys.

---

## 2. Supabase PostgreSQL Setup

1. Create separate Supabase projects for **Staging** and **Production** in the **South Asia (Mumbai - `ap-south-1`)** region.
2. Under **Settings -> Database -> Connection String**, copy:
   - **Transaction Pooler (`DATABASE_URL`)** on port `6543` with `?pgbouncer=true&sslmode=require` for serverless Next.js traffic.
   - **Direct Connection (`DIRECT_URL`)** on port `5432` with `?sslmode=require` for schema migrations and `pg_dump`.
3. Apply the versioned SQL migrations in order (`0001` through `0003`) and apply `database/rls-policies.sql` (see [`MIGRATIONS_AND_ROLLBACK.md`](./MIGRATIONS_AND_ROLLBACK.md)).
4. Confirm **Row-Level Security (RLS)** is enabled on all tables (`users`, `profiles`, `sessions`, `auth_challenges`, `saved_schemes`, `applications`, `document_progress`, `reminders`, `eligibility_assessments`, `feedback_tickets`, `schemes`, `categories`, `service_centers`).

---

## 3. Hosting Setup (Vercel)

1. Connect the repository to **Vercel** (`framework: nextjs`, root directory `.`).
2. `vercel.json` automatically configures:
   - Deployment region: **`bom1` (Mumbai, India)** for low-latency domestic access.
   - Security headers (`Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`).
   - Daily automated maintenance sweep cron (`/api/cron/maintenance` at `02:00 UTC`).
3. Build settings:
   - Install Command: `npm ci`
   - Build Command: `npm run build`
   - Node.js Version: `22.x`

### Alternative: Standalone Container Deployment
`next.config.ts` sets `output: "standalone"`. For Cloud Run / Docker / Fly.io:
```bash
npm ci
npm run build
NODE_ENV=production PORT=3000 node .next/standalone/server.js
```

---

## 4. Environment Variables (Development / Staging / Production)

Configure environment variables per Vercel environment (**Project Settings -> Environment Variables**). Never commit `.env` or `.env.production` files.

| Variable | Dev | Staging | Production | Visibility |
| :--- | :--- | :--- | :--- | :--- |
| `APP_ENV` | `development` | `staging` | `production` | Server |
| `NEXT_PUBLIC_APP_ENV` | `development` | `staging` | `production` | Public |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | `https://staging.govtconnect.in` | `https://govtconnect.in` | Public |
| `DATABASE_URL` | Optional | Staging Pooler URL | Production Pooler URL | Server Secret |
| `DIRECT_URL` | Optional | Staging Direct URL | Production Direct URL | Server Secret |
| `SUPABASE_URL` | Optional | Staging URL | Production URL | Server |
| `SUPABASE_ANON_KEY` | Optional | Staging Anon Key | Production Anon Key | Server |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Staging Service Key | Production Service Key | Server Secret |
| `GOVTCONNECT_SECRET` | Random local | Unique 64-hex (`openssl rand -hex 32`) | Unique 64-hex (`openssl rand -hex 32`) | Server Secret |
| `ALLOW_DEMO_OTP_PREVIEW` | `true` | `true` | `false` | Server |
| `SMTP_HOST` / `SMS_GATEWAY_URL` | Optional | Test sandbox | Verified transactional gateway | Server Secret |
| `CRON_SECRET` | Optional | 32+ char token | 32+ char token | Server Secret |
| `SENTRY_DSN` | Optional | Staging DSN | Production DSN | Server Secret |
| `ANALYTICS_ENABLED` | `true` | `true` | `true` | Server |
| `GEMINI_API_KEY` | Optional | Staging key | Production key | Server Secret |

---

## 5. Production Authentication Settings

- **Session Cookies (`src/lib/auth.ts`):** In `production`, cookies automatically enforce `HttpOnly`, `Secure`, `SameSite=None`, and `Partitioned`, signed via `HMAC-SHA256` with `GOVTCONNECT_SECRET`.
- **CSRF Guard:** State-changing authenticated endpoints verify `Origin` against `Host` / `X-Forwarded-Host`.
- **OTP Delivery:** Setting `ALLOW_DEMO_OTP_PREVIEW=false` in Production ensures preview OTP codes are never returned in API responses; OTPs require a configured `SMTP_HOST` or `SMS_GATEWAY_URL`.
- **Demo Accounts:** Remove or disable evaluation demo accounts in Production (`citizen@govtconnect.demo`, `verifier@govtconnect.demo`, `admin@govtconnect.demo`), and provision real `admin` / `verifier` accounts with unique passwords.
- **No Sensitive Govt IDs:** Aadhaar, PAN, and banking credentials are strictly rejected by validation and scrubbed from telemetry via `redactSensitiveInfo()`.

---

## 6. Domain Configuration & HTTPS

1. Add `govtconnect.in` and `www.govtconnect.in` in **Vercel -> Domains**.
2. Point DNS records:
   - `A` record for `@` -> `76.76.21.21` (Vercel Anycast)
   - `CNAME` record for `www` -> `cname.vercel-dns.com`
3. Enable automatic **Let's Encrypt TLS** and redirect `www` -> apex `https://govtconnect.in`.
4. Verify HSTS (`Strict-Transport-Security`) and SSL Labs A+ rating after DNS propagation.

---

## 7. Automated Database Backups

1. **Supabase Managed Backups:** Enable **Daily Automated Backups** (minimum 7-day retention) and **Point-in-Time Recovery (PITR)** on Production Supabase.
2. **Logical Encrypted Offsite Snapshot (Optional Scheduled Job):**
   ```bash
   pg_dump "$DIRECT_URL" --format=custom --no-owner --no-privileges \
     | gzip > "govtconnect-prod-$(date +%Y%m%d).dump.gz"
   ```
   Encrypt backup archives at rest using KMS/GPG and store in an access-restricted bucket; never commit dumps to Git.
3. **Catalog JSON Backup:** Admins can export a zero-PII public scheme/category snapshot anytime via `/admin` -> **Deploy & Monitoring -> Export Backup JSON**.

---

## 8. Error, Analytics & Performance Monitoring

- **Health Endpoint:** `GET /api/health` checks database connectivity, query latency, latest applied migration, and runtime memory without exposing secrets or PII. Configure uptime monitors (Vercel Monitoring, Better Stack, or Checkly) to poll `https://govtconnect.in/api/health` every 60 seconds.
- **Web Vitals & Error Telemetry:** `TelemetryReporter` (`src/components/TelemetryReporter.tsx`) reports anonymized `TTFB`, `LCP`, page views, and unhandled client errors to `POST /api/telemetry`. All payloads pass through `redactSensitiveInfo()` (`src/lib/crypto.ts`) to strip emails, phone numbers, tokens, and IDs before storage.
- **Error Forwarding:** Set `SENTRY_DSN` in Production environment variables to forward redacted server exceptions alongside the built-in `/admin` -> **Deploy & Monitoring** panel.
