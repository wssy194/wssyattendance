-- =============================================================
-- Migration 008: audit_logs
-- =============================================================
-- Append-only trail of security-relevant and data-changing actions
-- (logins, staff CRUD, settings changes, rejected webhook attempts, etc).
CREATE TABLE IF NOT EXISTS audit_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  user_label    VARCHAR(255), -- denormalized snapshot (name/email) in case the user is later deleted
  action        VARCHAR(100) NOT NULL,   -- e.g. "LOGIN", "STAFF_CREATE", "WEBHOOK_REJECTED"
  description   TEXT,
  ip_address    VARCHAR(64),
  metadata      JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs (user_id);

COMMENT ON TABLE audit_logs IS 'Append-only audit trail for security and compliance review.';
