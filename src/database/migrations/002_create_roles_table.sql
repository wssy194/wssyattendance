-- =============================================================
-- Migration 002: roles
-- =============================================================
-- Holds the human-readable role catalogue and a JSON permission map.
-- The `user_role` enum on `users.role` is the fast, indexable field used
-- for RBAC checks; this table is the source of truth for what each role
-- is allowed to do, surfaced in the admin UI's "Roles & Permissions" screen.
CREATE TABLE IF NOT EXISTS roles (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name     user_role NOT NULL UNIQUE,
  permissions   JSONB NOT NULL DEFAULT '{}'::jsonb,
  description   TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE roles IS 'Catalogue of system roles and their permission maps for RBAC.';
COMMENT ON COLUMN roles.permissions IS
  'JSON map of resource -> array of allowed actions, e.g. {"staff": ["read","write"]}';
