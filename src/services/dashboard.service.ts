/**
 * dashboard.service.ts
 * -----------------------------------------------------------------------
 * Aggregates everything the admin dashboard's cards and charts need into
 * one call, so the frontend can render the whole dashboard from a single
 * GET /api/dashboard request instead of many round trips.
 */
import { subDays, format } from 'date-fns';
import { attendanceRepository } from '../repositories/attendance.repository';
import { reportRepository } from '../repositories/report.repository';
import { staffRepository } from '../repositories/staff.repository';
import { settingsRepository } from '../repositories/settings.repository';
import { toSchoolDate } from '../utils/attendanceTime';
import { pool } from '../config/database';

export const dashboardService = {
  async getSummary() {
    const settings = await settingsRepository.get();
    const today = toSchoolDate(new Date(), settings.timezone);
    const thirtyDaysAgo = format(subDays(new Date(), 29), 'yyyy-MM-dd');

    const [totalStaff, statusCounts, hoursToday, trend, departmentBreakdown, recentActivity] = await Promise.all([
      staffRepository.count(),
      attendanceRepository.countByStatusForDate(today),
      attendanceRepository.sumHoursWorkedForDate(today),
      reportRepository.attendanceTrend(thirtyDaysAgo, today),
      reportRepository.departmentReport(today, today),
      pool.query(
        `SELECT a.id, a.date, a.sign_in, a.sign_out, a.status,
                s.first_name, s.last_name, s.staff_id AS staff_code
         FROM attendance a
         JOIN staff s ON s.id = a.staff_id
         WHERE a.date = $1
         ORDER BY GREATEST(a.sign_in, COALESCE(a.sign_out, a.sign_in)) DESC
         LIMIT 15`,
        [today]
      ),
    ]);

    const presentToday = statusCounts.present + statusCounts.late + statusCounts.early_leave + statusCounts.late_and_early_leave;
    const lateToday = statusCounts.late + statusCounts.late_and_early_leave;
    const earlyLeaveToday = statusCounts.early_leave + statusCounts.late_and_early_leave;
    const absentToday = Math.max(totalStaff - presentToday, 0);
    const attendancePercentageToday = totalStaff > 0 ? Math.round((presentToday / totalStaff) * 10000) / 100 : 0;

    return {
      cards: {
        totalStaff,
        presentToday,
        lateToday,
        absentToday,
        earlyLeaveToday,
        attendancePercentageToday,
        hoursWorkedToday: hoursToday,
      },
      charts: {
        attendanceTrend: trend,
        departmentAttendance: departmentBreakdown,
        lateEmployeesToday: lateToday,
        hoursWorkedToday: hoursToday,
      },
      recentActivity: recentActivity.rows,
    };
  },
};
