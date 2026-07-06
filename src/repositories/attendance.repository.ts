/**
 * attendance.repository.ts
 * -----------------------------------------------------------------------
 * CRUD for the `attendance` table. Aggregation/report queries (daily,
 * weekly, monthly, percentage, etc.) live in report.repository.ts to keep
 * this file focused on single-record reads/writes used by the scan flow.
 */
import { PoolClient } from 'pg';
import { pool } from '../config/database';
import { Attendance, AttendanceFilters, AttendanceStatus, PaginatedResult } from '../types';

function mapRow(row: any): Attendance {
  return {
    id: row.id,
    staffId: row.staff_id,
    date: row.date instanceof Date ? row.date.toISOString().slice(0, 10) : row.date,
    signIn: row.sign_in,
    signOut: row.sign_out,
    hoursWorked: row.hours_worked !== null ? Number(row.hours_worked) : null,
    status: row.status,
    signature: row.signature,
    latitude: row.latitude !== null ? Number(row.latitude) : null,
    longitude: row.longitude !== null ? Number(row.longitude) : null,
    remarks: row.remarks,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    staffFullName: row.staff_full_name ?? undefined,
    staffCode: row.staff_code ?? undefined,
    departmentName: row.department_name ?? undefined,
  };
}

const JOIN_SELECT = `
  a.*,
  (s.first_name || ' ' || s.last_name) AS staff_full_name,
  s.staff_id AS staff_code,
  d.department_name
  FROM attendance a
  JOIN staff s ON s.id = a.staff_id
  LEFT JOIN departments d ON d.id = s.department_id
`;

export const attendanceRepository = {
  /** Finds today's (or any given date's) attendance row for a staff member — the core duplicate-scan check. */
  async findByStaffAndDate(staffId: string, date: string, client?: PoolClient): Promise<Attendance | null> {
    const runner = client ?? pool;
    const result = await runner.query(`SELECT ${JOIN_SELECT} WHERE a.staff_id = $1 AND a.date = $2`, [staffId, date]);
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  },

  async findById(id: string): Promise<Attendance | null> {
    const result = await pool.query(`SELECT ${JOIN_SELECT} WHERE a.id = $1`, [id]);
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  },

  async createSignIn(
    input: { staffId: string; date: string; signIn: Date; status: AttendanceStatus; signature: string | null; latitude: number | null; longitude: number | null },
    client?: PoolClient
  ): Promise<Attendance> {
    const runner = client ?? pool;
    const result = await runner.query(
      `INSERT INTO attendance (staff_id, date, sign_in, status, signature, latitude, longitude)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [input.staffId, input.date, input.signIn, input.status, input.signature, input.latitude, input.longitude]
    );
    return mapRow(result.rows[0]);
  },

  async recordSignOut(
    id: string,
    input: { signOut: Date; hoursWorked: number; status: AttendanceStatus },
    client?: PoolClient
  ): Promise<Attendance> {
    const runner = client ?? pool;
    const result = await runner.query(
      `UPDATE attendance SET sign_out = $2, hours_worked = $3, status = $4 WHERE id = $1 RETURNING *`,
      [id, input.signOut, input.hoursWorked, input.status]
    );
    return mapRow(result.rows[0]);
  },

  /** Manual correction/creation by an Administrator or HR user (see attendance.controller.ts). */
  async upsertManual(input: {
    staffId: string;
    date: string;
    signIn: Date | null;
    signOut: Date | null;
    hoursWorked: number | null;
    status: AttendanceStatus;
    remarks: string | null;
  }): Promise<Attendance> {
    const result = await pool.query(
      `INSERT INTO attendance (staff_id, date, sign_in, sign_out, hours_worked, status, remarks)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (staff_id, date)
       DO UPDATE SET sign_in = EXCLUDED.sign_in, sign_out = EXCLUDED.sign_out,
                     hours_worked = EXCLUDED.hours_worked, status = EXCLUDED.status,
                     remarks = EXCLUDED.remarks
       RETURNING *`,
      [input.staffId, input.date, input.signIn, input.signOut, input.hoursWorked, input.status, input.remarks]
    );
    return mapRow(result.rows[0]);
  },

  async list(filters: AttendanceFilters, page: number, pageSize: number): Promise<PaginatedResult<Attendance>> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (filters.departmentId) {
      values.push(filters.departmentId);
      conditions.push(`s.department_id = $${values.length}`);
    }
    if (filters.staffId) {
      values.push(filters.staffId);
      conditions.push(`a.staff_id = $${values.length}`);
    }
    if (filters.status) {
      values.push(filters.status);
      conditions.push(`a.status = $${values.length}`);
    }
    if (filters.dateFrom) {
      values.push(filters.dateFrom);
      conditions.push(`a.date >= $${values.length}`);
    }
    if (filters.dateTo) {
      values.push(filters.dateTo);
      conditions.push(`a.date <= $${values.length}`);
    }
    if (filters.search) {
      values.push(`%${filters.search.toLowerCase()}%`);
      conditions.push(`(LOWER(s.first_name) LIKE $${values.length} OR LOWER(s.last_name) LIKE $${values.length} OR LOWER(s.staff_id) LIKE $${values.length})`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM attendance a JOIN staff s ON s.id = a.staff_id ${whereClause}`,
      values
    );
    const total = countResult.rows[0].total as number;

    const offset = (page - 1) * pageSize;
    values.push(pageSize, offset);
    const dataResult = await pool.query(
      `SELECT ${JOIN_SELECT} ${whereClause} ORDER BY a.date DESC, a.sign_in DESC NULLS LAST LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );

    return {
      items: dataResult.rows.map(mapRow),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  },

  async countByStatusForDate(date: string): Promise<Record<AttendanceStatus, number>> {
    const result = await pool.query(`SELECT status, COUNT(*)::int AS count FROM attendance WHERE date = $1 GROUP BY status`, [date]);
    const base: Record<AttendanceStatus, number> = { present: 0, late: 0, early_leave: 0, late_and_early_leave: 0, absent: 0 };
    for (const row of result.rows) {
      base[row.status as AttendanceStatus] = row.count;
    }
    return base;
  },

  async sumHoursWorkedForDate(date: string): Promise<number> {
    const result = await pool.query(`SELECT COALESCE(SUM(hours_worked), 0) AS total FROM attendance WHERE date = $1`, [date]);
    return Number(result.rows[0].total);
  },
};
