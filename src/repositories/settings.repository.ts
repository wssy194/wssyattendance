/**
 * settings.repository.ts
 * -----------------------------------------------------------------------
 * The `settings` table always has exactly one row (id = 1, enforced by a
 * CHECK constraint — see migration 007). Reads/writes always target that
 * row.
 */
import { pool } from '../config/database';
import { Settings } from '../types';

function mapRow(row: any): Settings {
  return {
    officeStart: row.office_start.slice(0, 5), // "07:30:00" -> "07:30"
    officeEnd: row.office_end.slice(0, 5),
    gracePeriod: row.grace_period,
    schoolName: row.school_name,
    schoolLogoUrl: row.school_logo_url,
    timezone: row.timezone,
    updatedAt: row.updated_at,
  };
}

export const settingsRepository = {
  async get(): Promise<Settings> {
    const result = await pool.query('SELECT * FROM settings WHERE id = 1');
    return mapRow(result.rows[0]);
  },

  async update(input: Partial<{ officeStart: string; officeEnd: string; gracePeriod: number; schoolName: string; schoolLogoUrl: string | null; timezone: string }>): Promise<Settings> {
    const result = await pool.query(
      `UPDATE settings SET
         office_start = COALESCE($1, office_start),
         office_end = COALESCE($2, office_end),
         grace_period = COALESCE($3, grace_period),
         school_name = COALESCE($4, school_name),
         school_logo_url = COALESCE($5, school_logo_url),
         timezone = COALESCE($6, timezone),
         updated_at = now()
       WHERE id = 1
       RETURNING *`,
      [
        input.officeStart ?? null,
        input.officeEnd ?? null,
        input.gracePeriod ?? null,
        input.schoolName ?? null,
        input.schoolLogoUrl ?? null,
        input.timezone ?? null,
      ]
    );
    return mapRow(result.rows[0]);
  },
};
