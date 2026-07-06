/**
 * report.repository.ts
 * -----------------------------------------------------------------------
 * Read-only aggregation queries backing the /api/reports/* endpoints and
 * the dashboard charts. Each function returns plain rows shaped for its
 * specific report — no shared mapper, since each report has a different
 * shape by design.
 */
import { pool } from '../config/database';

export const reportRepository = {
  /** Attendance rows for a single day, one per staff member who scanned. */
  async dailyReport(date: string) {
    const result = await pool.query(
      `SELECT a.id, a.date, a.sign_in, a.sign_out, a.hours_worked, a.status,
              s.staff_id AS staff_code, s.first_name, s.last_name, d.department_name
       FROM attendance a
       JOIN staff s ON s.id = a.staff_id
       LEFT JOIN departments d ON d.id = s.department_id
       WHERE a.date = $1
       ORDER BY s.first_name ASC, s.last_name ASC`,
      [date]
    );
    return result.rows;
  },

  /** Attendance rows across an arbitrary date range (used for weekly/monthly/custom reports). */
  async rangeReport(dateFrom: string, dateTo: string, departmentId?: string) {
    const values: unknown[] = [dateFrom, dateTo];
    let departmentClause = '';
    if (departmentId) {
      values.push(departmentId);
      departmentClause = `AND s.department_id = $${values.length}`;
    }
    const result = await pool.query(
      `SELECT a.id, a.date, a.sign_in, a.sign_out, a.hours_worked, a.status,
              s.staff_id AS staff_code, s.first_name, s.last_name, d.department_name
       FROM attendance a
       JOIN staff s ON s.id = a.staff_id
       LEFT JOIN departments d ON d.id = s.department_id
       WHERE a.date BETWEEN $1 AND $2 ${departmentClause}
       ORDER BY a.date ASC, s.first_name ASC`,
      values
    );
    return result.rows;
  },

  /** Per-department summary counts within a date range. */
  async departmentReport(dateFrom: string, dateTo: string) {
    const result = await pool.query(
      `SELECT d.id AS department_id, d.department_name,
              COUNT(*) FILTER (WHERE a.status = 'present') AS present_count,
              COUNT(*) FILTER (WHERE a.status IN ('late','late_and_early_leave')) AS late_count,
              COUNT(*) FILTER (WHERE a.status IN ('early_leave','late_and_early_leave')) AS early_leave_count,
              COUNT(*) FILTER (WHERE a.status = 'absent') AS absent_count,
              COALESCE(SUM(a.hours_worked), 0) AS total_hours_worked
       FROM attendance a
       JOIN staff s ON s.id = a.staff_id
       LEFT JOIN departments d ON d.id = s.department_id
       WHERE a.date BETWEEN $1 AND $2
       GROUP BY d.id, d.department_name
       ORDER BY d.department_name ASC`,
      [dateFrom, dateTo]
    );
    return result.rows;
  },

  /** Full attendance history for one employee within a date range, plus summary totals. */
  async employeeReport(staffId: string, dateFrom: string, dateTo: string) {
    const rows = await pool.query(
      `SELECT date, sign_in, sign_out, hours_worked, status, remarks
       FROM attendance
       WHERE staff_id = $1 AND date BETWEEN $2 AND $3
       ORDER BY date ASC`,
      [staffId, dateFrom, dateTo]
    );
    const summary = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'present') AS present_days,
         COUNT(*) FILTER (WHERE status IN ('late','late_and_early_leave')) AS late_days,
         COUNT(*) FILTER (WHERE status IN ('early_leave','late_and_early_leave')) AS early_leave_days,
         COUNT(*) FILTER (WHERE status = 'absent') AS absent_days,
         COALESCE(SUM(hours_worked), 0) AS total_hours_worked
       FROM attendance
       WHERE staff_id = $1 AND date BETWEEN $2 AND $3`,
      [staffId, dateFrom, dateTo]
    );
    return { records: rows.rows, summary: summary.rows[0] };
  },

  /** All late arrivals within a date range, most recent first. */
  async lateReport(dateFrom: string, dateTo: string) {
    const result = await pool.query(
      `SELECT a.date, a.sign_in, s.staff_id AS staff_code, s.first_name, s.last_name, d.department_name
       FROM attendance a
       JOIN staff s ON s.id = a.staff_id
       LEFT JOIN departments d ON d.id = s.department_id
       WHERE a.date BETWEEN $1 AND $2 AND a.status IN ('late','late_and_early_leave')
       ORDER BY a.date DESC, a.sign_in DESC`,
      [dateFrom, dateTo]
    );
    return result.rows;
  },

  /** All early departures within a date range, most recent first. */
  async earlyLeaveReport(dateFrom: string, dateTo: string) {
    const result = await pool.query(
      `SELECT a.date, a.sign_out, s.staff_id AS staff_code, s.first_name, s.last_name, d.department_name
       FROM attendance a
       JOIN staff s ON s.id = a.staff_id
       LEFT JOIN departments d ON d.id = s.department_id
       WHERE a.date BETWEEN $1 AND $2 AND a.status IN ('early_leave','late_and_early_leave')
       ORDER BY a.date DESC, a.sign_out DESC`,
      [dateFrom, dateTo]
    );
    return result.rows;
  },

  /** Attendance percentage per staff member = days-with-a-record / working-days-in-range. */
  async attendancePercentageReport(dateFrom: string, dateTo: string) {
    const result = await pool.query(
      `WITH working_days AS (
         SELECT generate_series($1::date, $2::date, '1 day')::date AS day
       ),
       working_day_count AS (
         SELECT COUNT(*) AS total FROM working_days WHERE EXTRACT(ISODOW FROM day) < 6
       )
       SELECT s.id AS staff_id, s.staff_id AS staff_code, s.first_name, s.last_name, d.department_name,
              COUNT(a.id) FILTER (WHERE a.status != 'absent') AS days_present,
              (SELECT total FROM working_day_count) AS total_working_days,
              ROUND(
                (COUNT(a.id) FILTER (WHERE a.status != 'absent')::numeric /
                 NULLIF((SELECT total FROM working_day_count), 0)) * 100, 2
              ) AS attendance_percentage
       FROM staff s
       LEFT JOIN departments d ON d.id = s.department_id
       LEFT JOIN attendance a ON a.staff_id = s.id AND a.date BETWEEN $1 AND $2
       WHERE s.active = true
       GROUP BY s.id, s.staff_id, s.first_name, s.last_name, d.department_name
       ORDER BY s.first_name ASC`,
      [dateFrom, dateTo]
    );
    return result.rows;
  },

  /** Daily present/late/absent counts across a range — feeds the dashboard "Attendance Trend" chart. */
  async attendanceTrend(dateFrom: string, dateTo: string) {
    const result = await pool.query(
      `SELECT date,
              COUNT(*) FILTER (WHERE status = 'present') AS present_count,
              COUNT(*) FILTER (WHERE status IN ('late','late_and_early_leave')) AS late_count,
              COUNT(*) FILTER (WHERE status = 'absent') AS absent_count
       FROM attendance
       WHERE date BETWEEN $1 AND $2
       GROUP BY date
       ORDER BY date ASC`,
      [dateFrom, dateTo]
    );
    return result.rows;
  },
};
