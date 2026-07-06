-- =============================================================
-- Migration 003: users
-- =============================================================
-- System login accounts (Administrator / HR / Viewer). These are NOT the
-- same as `staff` rows — a staff member who also needs dashboard access
-- gets a `users` row referencing them via `staff_id` (nullable, since most
-- admin users are not teaching/support staff themselves).
CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(150) NOT NULL,
  email           VARCHAR(255) NOT NULL UNIQUE,
  password_hash   VARCHAR(255) NOT NULL, -- bcrypt hash, never store plaintext
  role            user_role NOT NULL DEFAULT 'viewer',
  staff_id        UUID REFERENCES staff(id) ON DELETE SET NULL,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  last_login_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

COMMENT ON TABLE users IS 'Dashboard login accounts (Administrator, HR, Viewer roles).';
COMMENT ON COLUMN users.password_hash IS 'bcrypt hash (BCRYPT_SALT_ROUNDS from env), never plaintext.';
