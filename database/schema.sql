-- GovtConnect Supabase / PostgreSQL Production Schema (Consolidated Reference)
-- Independent Citizen Information & Discovery Platform
-- Security invariant: Never store Aadhaar numbers, PANs, raw OTPs, or banking credentials.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT,
  mobile_number TEXT,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'verifier', 'admin')),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'bn')),
  contact_verified BOOLEAN NOT NULL DEFAULT TRUE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  consent_accepted_at TIMESTAMPTZ,
  privacy_policy_accepted_at TIMESTAMPTZ,
  terms_accepted_at TIMESTAMPTZ,
  optional_data_consent BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique
  ON users (LOWER(email)) WHERE email IS NOT NULL AND email <> '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_mobile_unique
  ON users (mobile_number) WHERE mobile_number IS NOT NULL AND mobile_number <> '';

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

CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  age INTEGER CHECK (age IS NULL OR (age >= 0 AND age <= 120)),
  date_of_birth TEXT DEFAULT '',
  gender TEXT CHECK (gender IN ('', 'female', 'male', 'other', 'prefer_not_to_say')),
  marital_status TEXT DEFAULT '',
  state TEXT DEFAULT '',
  district TEXT DEFAULT '',
  residence_type TEXT CHECK (residence_type IN ('', 'rural', 'urban')),
  occupation TEXT DEFAULT '',
  education_level TEXT DEFAULT '',
  annual_income_inr INTEGER CHECK (annual_income_inr IS NULL OR annual_income_inr >= 0),
  income_range TEXT DEFAULT '',
  income_category TEXT DEFAULT '',
  social_category TEXT DEFAULT '',
  has_disability BOOLEAN DEFAULT FALSE,
  disability_percentage INTEGER CHECK (disability_percentage IS NULL OR (disability_percentage >= 0 AND disability_percentage <= 100)),
  is_student BOOLEAN DEFAULT FALSE,
  is_farmer BOOLEAN DEFAULT FALSE,
  is_entrepreneur BOOLEAN DEFAULT FALSE,
  encrypted_sensitive_notes TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  department TEXT NOT NULL,
  government_level TEXT NOT NULL CHECK (government_level IN ('Central', 'State', 'District', 'Local')),
  state_coverage TEXT NOT NULL DEFAULT 'All India',
  district_coverage TEXT NOT NULL DEFAULT 'All Districts',
  category TEXT NOT NULL,
  target_beneficiaries JSONB NOT NULL DEFAULT '[]'::jsonb,
  min_age INTEGER,
  max_age INTEGER,
  gender_requirement TEXT NOT NULL DEFAULT 'Any',
  income_limit_inr INTEGER,
  income_requirement_text TEXT NOT NULL DEFAULT 'Not specified / Check official guidelines',
  education_requirement TEXT NOT NULL DEFAULT 'Any',
  occupation_requirement TEXT NOT NULL DEFAULT 'Any',
  social_category_requirement TEXT NOT NULL DEFAULT 'All',
  disability_requirement TEXT NOT NULL DEFAULT 'None',
  other_eligibility JSONB NOT NULL DEFAULT '[]'::jsonb,
  benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  financial_assistance TEXT NOT NULL DEFAULT 'Unavailable / Varies by sub-component',
  opening_date TEXT NOT NULL DEFAULT 'Unavailable / Check official portal',
  deadline TEXT NOT NULL DEFAULT 'Unavailable / Ongoing or check official portal',
  required_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  application_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  official_url TEXT,
  official_source TEXT NOT NULL DEFAULT 'Unverified source',
  verification_status TEXT NOT NULL DEFAULT 'demo_sample' CHECK (verification_status IN ('verified_official', 'demo_sample', 'unverified', 'needs_review')),
  is_demonstration_data BOOLEAN NOT NULL DEFAULT TRUE,
  last_verified_date DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'upcoming', 'closed', 'under_review')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schemes_category ON schemes(category);
CREATE INDEX IF NOT EXISTS idx_schemes_state ON schemes(state_coverage);
CREATE INDEX IF NOT EXISTS idx_schemes_status ON schemes(status);
CREATE INDEX IF NOT EXISTS idx_schemes_verification ON schemes(verification_status);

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

CREATE TABLE IF NOT EXISTS saved_schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheme_id TEXT NOT NULL REFERENCES schemes(scheme_id) ON DELETE CASCADE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, scheme_id)
);

CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheme_id TEXT NOT NULL REFERENCES schemes(scheme_id) ON DELETE CASCADE,
  stage TEXT NOT NULL DEFAULT 'drafting' CHECK (stage IN ('drafting', 'documents_ready', 'submitted', 'under_verification', 'approved', 'rejected')),
  reference_note TEXT DEFAULT '',
  applied_date DATE,
  next_action TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, scheme_id)
);

CREATE TABLE IF NOT EXISTS document_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheme_id TEXT NOT NULL REFERENCES schemes(scheme_id) ON DELETE CASCADE,
  document_name TEXT NOT NULL,
  is_ready BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, scheme_id, document_name)
);

CREATE TABLE IF NOT EXISTS reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheme_id TEXT REFERENCES schemes(scheme_id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  due_date DATE,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_centers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  service_type TEXT NOT NULL,
  government_level TEXT NOT NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  address TEXT NOT NULL,
  timings TEXT NOT NULL,
  helpline TEXT,
  official_url TEXT,
  verification_status TEXT NOT NULL DEFAULT 'demo_sample'
);

CREATE TABLE IF NOT EXISTS feedback_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  ticket_type TEXT NOT NULL CHECK (ticket_type IN ('scheme_correction', 'broken_link', 'support', 'feedback')),
  scheme_id TEXT,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  contact_email TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved')),
  resolution_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS verification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheme_id TEXT NOT NULL REFERENCES schemes(scheme_id) ON DELETE CASCADE,
  verifier_id UUID REFERENCES users(id) ON DELETE SET NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  notes TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
