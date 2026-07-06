-- =============================================================
-- Migration 001: Extensions and shared enum types
-- =============================================================
-- uuid-ossp gives us gen_random_uuid()/uuid_generate_v4() for primary keys.
-- pgcrypto is required by Supabase for gen_random_uuid() on some plans.
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Attendance status: what the day's record ended up being classified as.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'attendance_status') THEN
    CREATE TYPE attendance_status AS ENUM (
      'present',       -- signed in on time, no early leave
      'late',          -- signed in after grace period
      'early_leave',   -- signed out before office_end
      'late_and_early_leave',
      'absent'         -- no scan recorded for the day (system-generated)
    );
  END IF;
END $$;

-- Staff account status is a simple boolean (active) in the `staff` table,
-- but we keep an enum for user (system login) roles for RBAC clarity.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('administrator', 'hr', 'viewer');
  END IF;
END $$;
