-- Migration 0003: Production Maintenance, Link Health Checks & Privacy-Safe Monitoring

BEGIN;

CREATE INDEX IF NOT EXISTS idx_schemes_verification ON schemes(verification_status);

CREATE TABLE IF NOT EXISTS link_health_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type TEXT NOT NULL CHECK (target_type IN ('scheme', 'service_center')),
  target_id TEXT NOT NULL,
  target_name TEXT NOT NULL,
  url TEXT NOT NULL,
  http_status INTEGER,
  health_status TEXT NOT NULL CHECK (health_status IN ('healthy', 'redirect', 'broken', 'timeout', 'blocked_unsafe', 'missing_url')),
  latency_ms INTEGER,
  error_summary TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_link_health_target ON link_health_checks(target_id, checked_at DESC);

CREATE TABLE IF NOT EXISTS monitoring_events (
  id BIGSERIAL PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('error', 'performance', 'security')),
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warn', 'error', 'critical')),
  route TEXT NOT NULL,
  metric_name TEXT,
  metric_value DOUBLE PRECISION,
  message TEXT NOT NULL,
  context_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_monitoring_cat_time ON monitoring_events(category, created_at DESC);

CREATE TABLE IF NOT EXISTS maintenance_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_type TEXT NOT NULL CHECK (run_type IN ('link_check', 'catalog_audit', 'cron_sweep', 'backup_export')),
  triggered_by TEXT NOT NULL,
  summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('completed', 'partial', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO schema_migrations (version, description)
VALUES ('0003_maintenance_monitoring_tables', 'Automated broken link checking, Web Vitals/error telemetry, and maintenance run audits')
ON CONFLICT (version) DO NOTHING;

COMMIT;
