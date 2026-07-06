-- =============================================================
-- Migration 006: attendance
-- =============================================================
-- One row per staff member per calendar day. sign_in/sign_out are
-- timestamptz so we always know the exact scan moment; `date` is a
-- generated column so we can uniquely constrain "one record per staff
-- per day" and index/filter by day cheaply without timezone math at
-- query time.
CREATE TABLE IF NOT EXISTS attendance (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id        UUID NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  date            DATE NOT NULL,
  sign_in         TIMESTAMPTZ,
  sign_out        TIMESTAMPTZ,
  hours_worked    NUMERIC(5,2),          -- decimal hours, e.g. 8.50 = 8h30m
  status          attendance_status NOT NULL DEFAULT 'present',
  signature       TEXT,                  -- base64 or Supabase Storage URL of captured signature
  latitude        NUMERIC(9,6),
  longitude       NUMERIC(9,6),
  remarks         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_attendance_staff_date UNIQUE (staff_id, date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_staff ON attendance (staff_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance (date);
CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance (status);
CREATE INDEX IF NOT EXISTS idx_attendance_staff_date ON attendance (staff_id, date);

COMMENT ON TABLE attendance IS 'One row per staff member per day; sign-in/out, hours worked, and status.';
COMMENT ON CONSTRAINT uq_attendance_staff_date ON attendance IS
  'Enforces exactly one attendance record per staff member per day; the service layer relies on this to detect duplicate scans.';
