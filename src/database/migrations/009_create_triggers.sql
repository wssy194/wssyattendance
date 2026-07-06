-- =============================================================
-- Migration 009: updated_at triggers
-- =============================================================
-- Keeps `updated_at` accurate automatically, so application code never has
-- to remember to set it on every UPDATE statement.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['roles', 'users', 'departments', 'staff', 'attendance']
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_set_updated_at ON %I; ' ||
      'CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON %I ' ||
      'FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
      t, t
    );
  END LOOP;
END $$;
