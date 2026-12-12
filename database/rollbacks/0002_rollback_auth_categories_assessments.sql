-- Rollback 0002: Revert Auth OTP, Sessions, Categories & Eligibility Assessments
-- WARNING: Review row preservation before running on production; back up tables first.

BEGIN;

DROP TABLE IF EXISTS eligibility_assessments;
DROP TABLE IF EXISTS categories;
DROP INDEX IF EXISTS idx_auth_challenges_lookup;
DROP TABLE IF EXISTS auth_challenges;
DROP INDEX IF EXISTS idx_sessions_user_expires;
DROP TABLE IF EXISTS sessions;

ALTER TABLE profiles
  DROP COLUMN IF EXISTS income_category,
  DROP COLUMN IF EXISTS income_range,
  DROP COLUMN IF EXISTS marital_status,
  DROP COLUMN IF EXISTS date_of_birth;

DROP INDEX IF EXISTS idx_users_mobile_unique;
DROP INDEX IF EXISTS idx_users_email_unique;

ALTER TABLE users
  DROP COLUMN IF EXISTS optional_data_consent,
  DROP COLUMN IF EXISTS terms_accepted_at,
  DROP COLUMN IF EXISTS privacy_policy_accepted_at,
  DROP COLUMN IF EXISTS onboarding_completed,
  DROP COLUMN IF EXISTS contact_verified,
  DROP COLUMN IF EXISTS preferred_language,
  DROP COLUMN IF EXISTS mobile_number;

DELETE FROM schema_migrations WHERE version = '0002_auth_otp_categories_assessments';

COMMIT;
