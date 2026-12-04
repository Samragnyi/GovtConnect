-- GovtConnect Supabase Row-Level Security (RLS) Policies
-- Ensures strict user data isolation and role-based access control.

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_centers ENABLE ROW LEVEL SECURITY;

-- Public read access for schemes & service centers (no login required to browse)
CREATE POLICY "Public schemes are readable" ON schemes
  FOR SELECT USING (true);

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

-- Admin / Verifier elevated policies via role claim
CREATE POLICY "Admins and verifiers manage schemes" ON schemes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'verifier')
    )
  );
