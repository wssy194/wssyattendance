/**
 * report.service.ts
 * -----------------------------------------------------------------------
 * Thin orchestration over report.repository.ts: resolves date ranges
 * (e.g. "weekly" = last 7 days) and returns report data ready for JSON,
 * CSV, Excel, or PDF rendering (see utils/export.ts for the actual file
 * generation, used by report.controller.ts).
 */
import { addDays, endOfMonth, format, startOfMonth, startOfWeek, subDays } from 'date-fns';
import { reportRepository } from '../repositories/report.repository';
import { toSchoolDate } from '../utils/attendanceTime';
import { settingsRepository } from '../repositories/settings.repository';

function todayInSchoolTz(timezone: string): string {
  return toSchoolDate(new Date(), timezone);
}

export const reportService = {
  async daily(date?: string) {
    const settings = await settingsRepository.get();
    const targetDate = date ?? todayInSchoolTz(settings.timezone);
    const records = await reportRepository.dailyReport(targetDate);
    return { date: targetDate, records };
  },

  async weekly(weekStart?: string) {
    const settings = await settingsRepository.get();
    const start = weekStart ?? format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const end = format(addDays(new Date(start), 6), 'yyyy-MM-dd');
    const records = await reportRepository.rangeReport(start, end);
    return { dateFrom: start, dateTo: end, records };
  },

  async monthly(month?: string) {
    // `month` is "YYYY-MM"; defaults to the current month.
    const base = month ? new Date(`${month}-01T00:00:00Z`) : new Date();
    const start = format(startOfMonth(base), 'yyyy-MM-dd');
    const end = format(endOfMonth(base), 'yyyy-MM-dd');
    const records = await reportRepository.rangeReport(start, end);
    return { dateFrom: start, dateTo: end, records };
  },

  async department(dateFrom: string, dateTo: string) {
    const records = await reportRepository.departmentReport(dateFrom, dateTo);
    return { dateFrom, dateTo, records };
  },

  async employee(staffId: string, dateFrom: string, dateTo: string) {
    const { records, summary } = await reportRepository.employeeReport(staffId, dateFrom, dateTo);
    return { staffId, dateFrom, dateTo, records, summary };
  },

  async late(dateFrom: string, dateTo: string) {
    const records = await reportRepository.lateReport(dateFrom, dateTo);
    return { dateFrom, dateTo, records };
  },

  async earlyLeave(dateFrom: string, dateTo: string) {
    const records = await reportRepository.earlyLeaveReport(dateFrom, dateTo);
    return { dateFrom, dateTo, records };
  },

  async attendancePercentage(dateFrom: string, dateTo: string) {
    const records = await reportRepository.attendancePercentageReport(dateFrom, dateTo);
    return { dateFrom, dateTo, records };
  },

  /** Convenience default range helper shared by controllers ("last 30 days" when no range given). */
  defaultRange(): { dateFrom: string; dateTo: string } {
    const dateTo = format(new Date(), 'yyyy-MM-dd');
    const dateFrom = format(subDays(new Date(), 29), 'yyyy-MM-dd');
    return { dateFrom, dateTo };
  },
};
