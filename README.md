# GovtConnect — Citizen Benefits Discovery & Public Services Platform

> **Independence Notice:** GovtConnect is an independent citizen information and discovery platform. It is **not** an official Government of India or State Government portal. Sample records marked **Demonstration Sample** or **Unverified** must always be confirmed on official `.gov.in` portals before applying.

## Architecture Overview

- **Frontend & Backend:** Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS) with `output: "standalone"` and Vercel Mumbai (`bom1`) configuration (`vercel.json`).
- **Database (Zero-Config Local + Supabase PostgreSQL Production):**
  - Local development/preview automatically initializes SQLite via `node:sqlite` (`data/govtconnect.db`).
  - Production Supabase PostgreSQL schema, RLS policies, versioned migrations, and rollback scripts live in [`database/schema.sql`](database/schema.sql), [`database/rls-policies.sql`](database/rls-policies.sql), [`database/migrations/`](database/migrations/), and [`database/rollbacks/`](database/rollbacks/).
- **Security & Privacy:**
  - Zero Aadhaar, PAN, or OTP required to browse schemes or run the eligibility checker.
  - Passwords hashed with `crypto.scryptSync` + per-user random salt + timing-safe comparison.
  - `HMAC-SHA256` signed `httpOnly` / `Secure` session cookies backed by `sessions` + same-origin CSRF checks.
  - Sensitive household notes encrypted at rest using `AES-256-GCM`.
  - Privacy-safe telemetry & error monitoring automatically redacts emails, phones, tokens, and government IDs (`redactSensitiveInfo()`).
- **Observability & Automated Maintenance:**
  - Health endpoint (`GET /api/health`) and PII-redacted Web Vitals/error telemetry (`POST /api/telemetry`).
  - Scheduled & on-demand link health probes, expired deadline checks, 90-day freshness audits, sanitized catalog backup export, and Production Readiness diagnostics inside `/admin`.

## Operational Documentation

- [Production Deployment Guide](docs/DEPLOYMENT_GUIDE.md) (Vercel, Supabase PostgreSQL, Dev/Staging/Prod environments, HTTPS, Auth, Backups, Monitoring)
- [Database Migrations & Rollback Plans](docs/MIGRATIONS_AND_ROLLBACK.md)
- [Maintenance & Operations SOP](docs/MAINTENANCE_SOP.md) (Broken links, outdated schemes, expired deadlines, security updates, user feedback)
- [Production Readiness Checklist](docs/PRODUCTION_READINESS_CHECKLIST.md)

## Running Locally

```bash
cp .env.example .env.local
npm install
npm run dev
```

Verify migration & rollback integrity:

```bash
node scripts/verify-migrations.mjs
```

Open [http://localhost:3000](http://localhost:3000).

## Demonstration Accounts

On `/auth/login`, quick-fill buttons are provided for non-production evaluation (password: `DemoPass@2026`):
- **Citizen (West Bengal):** `citizen@govtconnect.demo`
- **Content Verifier:** `verifier@govtconnect.demo`
- **Platform Admin:** `admin@govtconnect.demo`
