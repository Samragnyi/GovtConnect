# GovtConnect Database Migration & Rollback Procedures

All PostgreSQL / Supabase schema changes must follow strictly ordered, transactional SQL migrations located in `database/migrations/` paired with verified rollback scripts in `database/rollbacks/`.

---

## 1. Migration Inventory

| Version | Forward Script | Rollback Script | Summary |
| :--- | :--- | :--- | :--- |
| `0001` | `database/migrations/0001_initial_core_schema.sql` | `database/rollbacks/0001_rollback_initial_core_schema.sql` | Core citizen users, profiles, schemes, saved items, applications, reminders, service centres, tickets, logs |
| `0002` | `database/migrations/0002_auth_otp_categories_assessments.sql` | `database/rollbacks/0002_rollback_auth_categories_assessments.sql` | Dual email/mobile auth, sessions, OTP challenges, data-driven categories, eligibility snapshots |
| `0003` | `database/migrations/0003_maintenance_monitoring_tables.sql` | `database/rollbacks/0003_rollback_maintenance_monitoring.sql` | Link health checks, PII-redacted monitoring events, maintenance audit runs |

Verify all migration/rollback pairs locally before deploying:
```bash
node scripts/verify-migrations.mjs
```

---

## 2. Forward Migration Procedure

1. **Dry-Run on Staging First:**
   Never apply an untested migration directly to Production. Always run against Staging first.
2. **Take Pre-Migration Backup (Production):**
   - Verify latest Supabase PITR checkpoint / trigger a manual backup snapshot.
   - Optionally export affected tables with `pg_dump "$DIRECT_URL" --format=custom`.
3. **Inspect Currently Applied Migrations:**
   ```bash
   psql "$DIRECT_URL" -c "SELECT version, applied_at FROM schema_migrations ORDER BY version;"
   ```
4. **Apply Pending Migrations Inside Transactions:**
   Each migration file begins with `BEGIN;` and ends with `COMMIT;` and inserts its record into `schema_migrations`:
   ```bash
   psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f database/migrations/0001_initial_core_schema.sql
   psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f database/migrations/0002_auth_otp_categories_assessments.sql
   psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f database/migrations/0003_maintenance_monitoring_tables.sql
   psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f database/rls-policies.sql
   ```
5. **Post-Migration Verification:**
   - Call `GET /api/health` and verify `database.connected === true` and `database.latestMigration` matches the target version.
   - Smoke test login, `/schemes`, `/eligibility`, `/documents`, and `/admin`.

---

## 3. Rollback Plans

### Scenario A: Schema Migration Causes Application Regression Immediately After Deploy
1. **Revert Application Deployment First:**
   In Vercel (**Deployments**), click **Promote to Production** on the previous known-good deployment so running code no longer reads newly added columns/tables.
2. **Execute Corresponding Rollback Script (Staging -> Production):**
   ```bash
   psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f database/rollbacks/0003_rollback_maintenance_monitoring.sql
   ```
3. **Verify Health:**
   Confirm `schema_migrations` reflects the prior version and `/api/health` returns HTTP `200`.

### Scenario B: Destructive Data Loss or Corrupt Migration
1. **Enable Maintenance Banner / Pause Writes:** Temporarily route mutations or revert deployment.
2. **Restore via Supabase Point-in-Time Recovery (PITR):**
   - Open **Supabase Dashboard -> Database -> Backups -> Point in Time**.
   - Select the timestamp immediately preceding the incident (at least 1 minute before migration execution).
   - Restore to a clean branch/target or in-place per Supabase SOP.
3. **Reconcile & Smoke Test:** Re-verify RLS policies (`database/rls-policies.sql`) and run `/api/health` before restoring full citizen traffic.

---

## 4. Schema Change Guardrails
- Always make forward migrations **backward-compatible** during zero-downtime deploys (add nullable columns first; drop deprecated columns in a subsequent release).
- Never drop `users`, `profiles`, or `applications` columns in Production without archiving snapshots first.
- Keep `database/schema.sql` synchronized with the cumulative migration state.
