-- Rollback 0003: Revert Maintenance, Link Health Checks & Monitoring Tables

BEGIN;

DROP TABLE IF EXISTS maintenance_runs;
DROP INDEX IF EXISTS idx_monitoring_cat_time;
DROP TABLE IF EXISTS monitoring_events;
DROP INDEX IF EXISTS idx_link_health_target;
DROP TABLE IF EXISTS link_health_checks;
DROP INDEX IF EXISTS idx_schemes_verification;

DELETE FROM schema_migrations WHERE version = '0003_maintenance_monitoring_tables';

COMMIT;
