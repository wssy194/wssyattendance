-- =============================================================
-- Migration 007: settings
-- =============================================================
-- Single-row configuration table (enforced by the CHECK constraint below)
-- so the admin UI's "Settings" screen always edits the same record.
CREATE TABLE IF NOT EXISTS settings (
  id              SMALLINT PRIMARY KEY DEFAULT 1,
  office_start    TIME NOT NULL DEFAULT '07:30',
  office_end      TIME NOT NULL DEFAULT '16:00',
  grace_period    INTEGER NOT NULL DEFAULT 5, -- minutes
  school_name     VARCHAR(200) NOT NULL DEFAULT 'Precious School Complex',
  school_logo_url TEXT,
  timezone        VARCHAR(100) NOT NULL DEFAULT 'Africa/Accra',
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT settings_singleton CHECK (id = 1)
);

INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

COMMENT ON TABLE settings IS 'Single-row global configuration for business rules and branding.';
