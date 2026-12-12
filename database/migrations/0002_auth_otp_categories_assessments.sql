-- Migration 0002: Mobile/Email Auth, OTP Challenges, Discovery Categories & Eligibility Assessments

BEGIN;

ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_key;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS mobile_number TEXT,
  ADD COLUMN IF NOT EXISTS preferred_language TEXT NOT NULL DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS contact_verified BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS privacy_policy_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS optional_data_consent BOOLEAN NOT NULL DEFAULT TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique
  ON users (LOWER(email)) WHERE email IS NOT NULL AND email <> '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_mobile_unique
  ON users (mobile_number) WHERE mobile_number IS NOT NULL AND mobile_number <> '';

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS date_of_birth TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS marital_status TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS income_range TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS income_category TEXT DEFAULT '';

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_expires ON sessions(user_id, expires_at);

CREATE TABLE IF NOT EXISTS auth_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  identifier TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'mobile')),
  purpose TEXT NOT NULL CHECK (purpose IN ('login_otp', 'password_reset')),
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auth_challenges_lookup
  ON auth_challenges (identifier, purpose, created_at DESC);

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  legacy_slug TEXT,
  title TEXT NOT NULL,
  short_title TEXT NOT NULL,
  description TEXT NOT NULL,
  intro TEXT NOT NULL,
  overview TEXT NOT NULL,
  audience TEXT NOT NULL,
  icon_name TEXT NOT NULL DEFAULT 'LayoutGrid',
  illustration_key TEXT NOT NULL DEFAULT 'civic',
  subcategories JSONB NOT NULL DEFAULT '[]'::jsonb,
  available_benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  eligibility_conditions JSONB NOT NULL DEFAULT '[]'::jsonb,
  financial_assistance_summary TEXT NOT NULL DEFAULT '',
  essential_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
  related_slugs JSONB NOT NULL DEFAULT '[]'::jsonb,
  match_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS eligibility_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  input_json JSONB NOT NULL,
  summary_json JSONB NOT NULL,
  results_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO schema_migrations (version, description)
VALUES ('0002_auth_otp_categories_assessments', 'Dual email/mobile auth, sessions, OTP challenges, data-driven categories, and eligibility snapshots')
ON CONFLICT (version) DO NOTHING;

COMMIT;
