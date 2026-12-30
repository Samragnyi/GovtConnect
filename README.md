<div align="center">

<img src="public/images/govtconnect-logo.png" alt="GovtConnect — Empowering Citizens" width="210" />

# GovtConnect — Citizen Benefits & Public Services Discovery Platform

**Discover Central and State government schemes, scholarships, healthcare coverage, financial assistance, and statutory public services across India — in English, हिन्दी, and বাংলা.**

[![Next.js](https://img.shields.io/badge/Next.js-16.5-0F2744?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-0F2744?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-0F2744?style=for-the-badge&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0F2744?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)
[![Languages](https://img.shields.io/badge/Languages-EN%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A6%E0%A5%80%20%7C%20%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE-F97316?style=for-the-badge)](#multilingual--voice-experience)

[Features](#-key-features) • [Pages & Modules](#-pages--modules) • [Tech Stack](#-tech-stack) • [Getting Started](#-getting-started) • [Security & Privacy](#-security--privacy) • [Docs](#-operational-documentation)

</div>

---

> **Independence & Verification Notice:** GovtConnect is an independent citizen-information and scheme-discovery platform. It is **not** an official Government of India or State Government portal. Records marked **Demonstration Sample** or **Unverified** must always be confirmed on linked official `.gov.in` portals before applying.

---

## ✨ Key Features

### 🔍 Smart Scheme Explorer & Comparison
- **Typo-Tolerant Multilingual Search:** Instant search across scheme names, departments, beneficiaries, locations, and benefits (supports English, Hindi, and Bengali queries plus common transliteration typos).
- **Multi-Dimensional Filtering:** Filter by Government Level (Central / State), State & District coverage, Category, Age Group, Annual Income Bracket, Social Category, Benefit Type, Application Status, and Verification Status.
- **Side-by-Side Comparison (`/compare`):** Compare benefits, eligibility thresholds, financial assistance, and required documents across multiple schemes.

### 🧭 Personalized & Gender-Aware Eligibility Discovery
- **Interactive Eligibility Checker (`/eligibility`):** Evaluates age, gender, state, district, occupation, income, education, disability, and student/farmer/entrepreneur status into **Eligible**, **Potential**, or **Needs Verification** guidance without assuming eligibility from age alone.
- **Profile-Aware Recommendations:** Automatically respects the signed-in user's profile gender and state across search suggestions, explorer defaults, and assistant responses—showing applicable gender-specific schemes alongside all-gender schemes while supporting explicit family-member queries (e.g., searching or asking for *"ma"* / mother / daughter).

### 🎙️ Multilingual Voice & Citizen Assistant (`/assistant`)
- **English, Hindi & Bengali (`en` / `hi` / `bn`):** Instant UI translation, localized scheme catalogs, and natural speech synthesis using Indian English, Indian Hindi, and Indian Bengali voice profiles.
- **Grounded Scheme & Service Guidance:** Combines optional Gemini / OpenAI grounding with a fast, deterministic local scheme-matching engine and built-in privacy guardrails that reject sensitive Aadhaar, OTP, or banking numbers.
- **Floating Quick Assistant:** Accessible from any page via the bottom-right voice/chat drawer.

### 🏛️ 36 States/UTs & Public Service Directory
- **Public Services Directory (`/services`):** Browse 27+ statutory citizen services across 13 categories (Identity & Certificates, Healthcare, Education, Agriculture, Banking, Housing, Transport, Women & Child, Senior Citizens, Disability, Public Grievance, and Local Government) with a **Grid / List view toggle**.
- **Regional Coverage (`/states`):** Explore schemes and citizen facilitation centres (BSKs / CSCs) across all 36 Indian States and Union Territories.

### 📄 Citizen Workflow & Accessibility Tools
- **Document Checklist Assistant (`/documents`):** Interactive document preparation guides before visiting portals or facilitation centres.
- **Saved Schemes, Notifications & Application Tracker (`/saved`, `/notifications`, `/applications`):** Bookmark schemes, track application progress, and save citizen profile preferences (`/profile`, `/dashboard`).
- **Dark / Light Mode & Simplified Mode:** One-click theme switcher and high-clarity simplified reading mode for accessible citizen navigation.
- **Fast Support & Feedback (`/support`):** Integrated user feedback submission with optional email notification support.

---

## 🗺️ Pages & Modules

| Route | Purpose |
| :--- | :--- |
| `/` | Hero search, life-stage discovery, verified highlights, and platform overview |
| `/schemes` | Full scheme explorer with typo-tolerant search, multi-filters, and sorting |
| `/schemes/[slug]` | Detailed scheme breakdown, eligibility rules, documents, and official links |
| `/eligibility` | Step-by-step personalized scheme eligibility checker |
| `/assistant` | Full-screen Voice & Text Citizen Assistant (`EN` / `HI` / `BN`) |
| `/services` | Statutory public service directory with Grid / List toggle & category filters |
| `/states` | State & UT explorer with district-level coverage and facilitation centres |
| `/categories` | Browse welfare schemes grouped across 8 core welfare categories |
| `/compare` | Side-by-side comparison of selected schemes |
| `/documents` | Interactive document readiness checklist |
| `/saved` & `/applications` | Personal bookmarks and application progress tracker |
| `/dashboard` & `/profile` | Citizen dashboard and saved demographic preferences |
| `/admin` | Catalog verification, link-health probes, freshness audits, and diagnostics |

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router, Turbopack, `output: "standalone"`) & React 19 |
| **Language & Styling** | TypeScript 5, Tailwind CSS 4, Lucide React Icons |
| **Validation & Forms** | Zod schema validation & server-side sanitization |
| **Database** | Built-in `node:sqlite` (`data/govtconnect.db`) for zero-config local dev + Supabase PostgreSQL (`database/schema.sql`, RLS & versioned migrations) for production |
| **AI & Maps (Optional)** | `@google/genai`, OpenAI fallback, `@vis.gl/react-google-maps` |
| **Notifications & Email** | Nodemailer (`FEEDBACK_TO_EMAIL` / SMTP) |

---

## 🔒 Security & Privacy

- **No Aadhaar / PAN / OTP Required:** Browse schemes, run eligibility checks, and use the assistant without submitting sensitive government IDs.
- **Hardened Authentication:** Passwords hashed with `crypto.scryptSync` + per-user random salt and timing-safe comparison; `HMAC-SHA256` signed `httpOnly` session cookies with same-origin CSRF validation.
- **Encryption & PII Redaction:** Household context notes encrypted at rest with `AES-256-GCM`; telemetry and logs automatically redact phone numbers, emails, tokens, and IDs.
- **Assistant Safety Guardrail:** Automatically detects and blocks accidental entry of 12-digit Aadhaar numbers, OTPs, PINs, or bank credentials.

---

## 🚀 Getting Started

### 1. Clone & Configure Environment
```bash
git clone <your-repo-url>
cd govtconnect
cp .env.example .env.local
```

### 2. Install Dependencies & Run Development Server
```bash
npm install
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser. Local development automatically initializes SQLite (`data/govtconnect.db`) with seed schemes and facilitation centres.

### 3. Useful Scripts
```bash
npm run build                  # Production Next.js build
npm run lint                   # Run ESLint across the codebase
npm run i18n:check             # Verify EN / HI / BN translation completeness
node scripts/verify-migrations.mjs  # Verify SQL migration & rollback integrity
```

### Demonstration Accounts (Non-Production)
Quick-fill demo sign-in options are available on `/auth/login` (password: `DemoPass@2026`):
- **Citizen (West Bengal):** `citizen@govtconnect.demo`
- **Content Verifier:** `verifier@govtconnect.demo`
- **Platform Admin:** `admin@govtconnect.demo`

---

## 📚 Operational Documentation

- [Production Deployment Guide](docs/DEPLOYMENT_GUIDE.md) — Vercel, Supabase PostgreSQL, environments, HTTPS, backups, and monitoring
- [Database Migrations & Rollback Plans](docs/MIGRATIONS_AND_ROLLBACK.md) — Schema versioning and safe rollbacks
- [Maintenance & Operations SOP](docs/MAINTENANCE_SOP.md) — Link checks, freshness audits, and feedback handling
- [Production Readiness Checklist](docs/PRODUCTION_READINESS_CHECKLIST.md) — Pre-launch verification checklist

---

<div align="center">

Built with ❤️ for accessible citizen discovery across India — **GovtConnect**

</div>
