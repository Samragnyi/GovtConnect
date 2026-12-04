# GovtConnect — Citizen Benefits Discovery & Public Services Platform

> **Independence Notice:** GovtConnect is an independent citizen information and discovery platform. It is **not** an official Government of India or State Government portal. Sample records marked **Demonstration Sample** or **Unverified** must always be confirmed on official `.gov.in` portals before applying.

## Architecture Overview

- **Frontend & Backend:** Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS)
- **Database (Local Zero-Config + Cloud Ready):**
  - Built-in relational SQLite database via Node.js `node:sqlite` (`data/govtconnect.db`) seeded automatically on first launch.
  - Production PostgreSQL / Supabase DDL & Row-Level Security policies provided in [`database/schema.sql`](database/schema.sql) and [`database/rls-policies.sql`](database/rls-policies.sql).
- **Security & Privacy:**
  - Zero Aadhaar, PAN, or OTP required to browse schemes or run the eligibility checker.
  - Passwords hashed with `crypto.scryptSync` + per-user random salt + timing-safe comparison.
  - `HMAC-SHA256` signed `httpOnly` session cookies backed by a database `sessions` table.
  - Sensitive household notes encrypted at rest using `AES-256-GCM`.
  - Explicit consent tracking, full JSON data export (`GET /api/account`), and permanent account deletion (`DELETE /api/account`).
  - Role-Based Access Control (`citizen`, `verifier`, `admin`) enforced in API endpoints.
  - AI Assistant PII/credential guardrail automatically blocks accidental entry of 12-digit Aadhaar numbers, OTPs, passwords, or bank details.

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demonstration Accounts

On `/auth/login`, quick-fill buttons are provided for evaluation (password: `DemoPass@2026`):
- **Citizen (West Bengal):** `citizen@govtconnect.demo`
- **Content Verifier:** `verifier@govtconnect.demo`
- **Platform Admin:** `admin@govtconnect.demo`
