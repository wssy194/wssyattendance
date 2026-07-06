-- =============================================================
-- Migration 004: staff
-- =============================================================
-- `staff` is the roster of employees who scan QR codes to sign in/out.
-- `staff_id` is the human-facing code (e.g. "PSC-0042") printed on the ID
-- card and encoded in the QR image; `id` is the internal UUID primary key
-- used for all foreign keys, so ID cards can be reprinted with a new
-- human-readable code without breaking historical attendance records.
CREATE TABLE IF NOT EXISTS staff (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id        VARCHAR(50) NOT NULL UNIQUE, -- human-facing code, e.g. PSC-0042
  first_name      VARCHAR(100) NOT NULL,
  last_name       VARCHAR(100) NOT NULL,
  department_id   UUID REFERENCES departments(id) ON DELETE SET NULL,
  position        VARCHAR(150),
  phone           VARCHAR(30),
  email           VARCHAR(255) UNIQUE,
  photo_url       TEXT,                -- Supabase Storage public URL
  qr_code_url     TEXT,                -- Supabase Storage public URL of generated QR PNG
  qr_code_payload VARCHAR(100) UNIQUE, -- opaque token encoded inside the QR (not the raw staff_id)
  active          BOOLEAN NOT NULL DEFAULT true,
  last_scan_at    TIMESTAMPTZ,
  last_status     attendance_status,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_department ON staff (department_id);
CREATE INDEX IF NOT EXISTS idx_staff_active ON staff (active);
CREATE INDEX IF NOT EXISTS idx_staff_staff_id ON staff (staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_qr_payload ON staff (qr_code_payload);

COMMENT ON TABLE staff IS 'Employee roster; source of truth for QR-code identity and attendance eligibility.';
COMMENT ON COLUMN staff.qr_code_payload IS
  'Random opaque token embedded in the QR code URL/query string instead of the human-readable staff_id, so a photographed badge cannot be trivially guessed or enumerated.';
