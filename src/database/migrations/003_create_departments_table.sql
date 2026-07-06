-- =============================================================
-- Migration 003: departments
-- =============================================================
CREATE TABLE IF NOT EXISTS departments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_name   VARCHAR(150) NOT NULL UNIQUE,
  description        TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE departments IS 'Academic/administrative departments used to group staff.';
