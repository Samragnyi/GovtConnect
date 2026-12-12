# GovtConnect Ongoing Operations & Maintenance SOP

This Standard Operating Procedure defines the recurring workflows that keep **GovtConnect** accurate, secure, fast, and trustworthy for citizens across India.

---

## 1. Automated Daily Schedule (`02:00 UTC` via `/api/cron/maintenance`)
- **Link Health Probe:** Validates `official_url` targets for schemes and service centres using strict SSRF protection (blocking private/loopback/raw-IP hosts) and logs HTTP status codes and latency into `link_health_checks`.
- **Catalog Freshness & Deadline Sweep:** Flags schemes with past deadlines or verification reviews older than **90 days**.
- **Access:** Triggered automatically by Vercel Cron using `Authorization: Bearer <CRON_SECRET>`, or manually by admins/verifiers in `/admin` -> **Maintenance & Links**.

---

## 2. Broken Government Links Workflow
1. Monitor `/admin` -> **Maintenance & Links -> Latest Official Portal Link Health Checks** and user-submitted `broken_link` tickets.
2. When an external `.gov.in` portal returns HTTP `404`/`5xx` or times out consistently over 48 hours:
   - Check the parent Ministry / State Department homepage for a migrated portal URL (do **not** guess URLs).
   - If verified on an official circular/domain, update `official_url`, record a `verification_logs` note, and re-run **Probe Official Portal Links**.
   - If the program has been discontinued or moved offline, mark scheme status as `closed` or `under_review`.

---

## 3. Outdated Schemes & Expired Deadlines
- **90-Day Freshness SLA:** Every scheme marked `verified_official` must be re-reviewed at least once every **90 days** (`last_verified_date`).
- **Expired Deadlines:**
  - When `analyzeCatalogMaintenance()` flags an `expired_deadline`, the verifier inspects the official portal:
    - If a new cycle has opened, update `opening_date`, `deadline`, `last_verified_date`, and log the official source.
    - If the window closed permanently or awaits next fiscal notification, update `status` to `closed` or `under_review` and surface a clear notice so citizens do not prepare paperwork for a closed window.

---

## 4. Incorrect Information & User Feedback SLA
- Citizens submit reports on `/support` (`scheme_correction`, `broken_link`, `support`, `feedback`).
- **Triage Cadence:**
  - `broken_link` & `scheme_correction`: Triage within **48 business hours** under `/admin` -> **Corrections & Support**.
  - Cross-check citizen-reported discrepancies against official State/Central notifications before editing eligibility rules, income caps, or benefit amounts.
  - Record an explicit `resolution_note` explaining what was verified or updated when marking a ticket `resolved`.

---

## 5. Security Updates & Dependency Hygiene
1. **Weekly Dependency Audit:**
   Run `bun audit` / `npm audit` and review Next.js, React, Zod, and `@google/genai` advisories. Upgrade patched versions cleanly in Staging before Production promotion.
2. **Secret Rotation (Every 90 Days or Upon Incident):**
   Rotate `GOVTCONNECT_SECRET` (plan off-peak session rollover), `CRON_SECRET`, and third-party API keys.
3. **Log & Telemetry Hygiene Audit:**
   Verify error/performance monitoring records (`monitoring_events`) contain zero emails, phone numbers, tokens, Aadhaar/PAN sequences, or DSN strings (`redactSensitiveInfo()`).

---

## 6. Performance & Reliability Targets
- `/api/health` uptime target: **99.9%**
- Page **TTFB** target: **< 400ms**; **LCP** target: **< 2,500ms** on 4G mobile devices
- API error rate (`5xx`) threshold: **< 0.5%** (alert when exceeded in any 15-minute window)
