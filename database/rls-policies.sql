-- GovtConnect Supabase Row-Level Security (RLS) Policies
-- Enforces strict per-citizen isolation and Admin/Verifier RBAC.

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE eligibility_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE link_health_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoring_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE schema_migrations ENABLE ROW LEVEL SECURITY;

-- Public read access for non-PII discovery tables
CREATE POLICY "Public schemes are readable" ON schemes
  FOR SELECT USING (true);

CREATE POLICY "Public active categories are readable" ON categories
  FOR SELECT USING (is_active = true);

CREATE POLICY "Public service centers are readable" ON service_centers
  FOR SELECT USING (true);

-- Citizens manage only their own records
CREATE POLICY "Users read own account" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users manage own profile" ON profiles
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own saved schemes" ON saved_schemes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own applications" ON applications
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own document progress" ON document_progress
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own reminders" ON reminders
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own eligibility assessments" ON eligibility_assessments
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users read own feedback tickets" ON feedback_tickets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Anyone can submit feedback ticket" ON feedback_tickets
  FOR INSERT WITH CHECK (auth.uid() IS NULL OR auth.uid() = user_id);

-- Admin / Verifier elevated policies via users.role
CREATE POLICY "Admins and verifiers manage schemes" ON schemes
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'verifier'))
  );

CREATE POLICY "Admins manage categories" ON categories
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );

CREATE POLICY "Admins and verifiers manage tickets" ON feedback_tickets
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'verifier'))
  );

CREATE POLICY "Admins and verifiers read verification and maintenance tables" ON verification_logs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'verifier'))
  );

CREATE POLICY "Admins and verifiers manage link health checks" ON link_health_checks
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'verifier'))
  );

CREATE POLICY "Admins and verifiers read monitoring events" ON monitoring_events
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'verifier'))
  );

CREATE POLICY "Admins and verifiers manage maintenance runs" ON maintenance_runs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'verifier'))
  );

CREATE POLICY "Admins read schema migrations" ON schema_migrations
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'admin')
  );
