-- Rollback 0001: Revert Initial Core Schema
-- DESTRUCTIVE: Only intended for tearing down disposable staging/development environments.

BEGIN;

DROP TABLE IF EXISTS analytics_events;
DROP TABLE IF EXISTS verification_logs;
DROP TABLE IF EXISTS feedback_tickets;
DROP TABLE IF EXISTS service_centers;
DROP TABLE IF EXISTS reminders;
DROP TABLE IF EXISTS document_progress;
DROP TABLE IF EXISTS applications;
DROP TABLE IF EXISTS saved_schemes;
DROP TABLE IF EXISTS schemes;
DROP TABLE IF EXISTS profiles;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS schema_migrations;

COMMIT;
