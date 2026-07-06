/**
 * report.controller.ts
 * -----------------------------------------------------------------------
 * Every report endpoint supports `?format=json|csv|xlsx|pdf` (default
 * json). Export formats reuse the same `records` array each report
 * service call already returns, so exporting never duplicates a query.
 */
import { Request, Response } from 'express';
import { reportService } from '../services/report.service';
import { toCsv, toExcelBuffer, toPdfBuffer } from '../utils/export';
import { ValidationError } from '../utils/errors';

type ExportFormat = 'json' | 'csv' | 'xlsx' | 'pdf';

function getFormat(req: Request): ExportFormat {
  const format = (req.query.format as string | undefined)?.toLowerCase() ?? 'json';
  if (!['json', 'csv', 'xlsx', 'pdf'].includes(format)) {
    throw new ValidationError('format must be one of: json, csv, xlsx, pdf');
  }
  return format as ExportFormat;
}

async function respondWithReport(res: Response, title: string, filenameBase: string, format: ExportFormat, payload: { records: unknown[]; [key: string]: unknown }) {
  const rows = payload.records as Record<string, unknown>[];

  if (format === 'json') {
    res.json(payload);
    return;
  }
  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filenameBase}.csv"`);
    res.send(toCsv(rows));
    return;
  }
  if (format === 'xlsx') {
    const buffer = await toExcelBuffer(rows, title);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filenameBase}.xlsx"`);
    res.send(buffer);
    return;
  }
  // pdf
  const buffer = await toPdfBuffer(title, rows);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filenameBase}.pdf"`);
  res.send(buffer);
}

export const reportController = {
  async daily(req: Request, res: Response) {
    const format = getFormat(req);
    const payload = await reportService.daily(req.query.date as string | undefined);
    await respondWithReport(res, 'Daily Attendance Report', `daily-report-${payload.date}`, format, payload);
  },

  async weekly(req: Request, res: Response) {
    const format = getFormat(req);
    const payload = await reportService.weekly(req.query.weekStart as string | undefined);
    await respondWithReport(res, 'Weekly Attendance Report', `weekly-report-${payload.dateFrom}`, format, payload);
  },

  async monthly(req: Request, res: Response) {
    const format = getFormat(req);
    const payload = await reportService.monthly(req.query.month as string | undefined);
    await respondWithReport(res, 'Monthly Attendance Report', `monthly-report-${payload.dateFrom.slice(0, 7)}`, format, payload);
  },

  async department(req: Request, res: Response) {
    const format = getFormat(req);
    const { dateFrom, dateTo } = resolveRange(req);
    const payload = await reportService.department(dateFrom, dateTo);
    await respondWithReport(res, 'Department Attendance Report', `department-report-${dateFrom}-to-${dateTo}`, format, payload);
  },

  async employee(req: Request, res: Response) {
    const format = getFormat(req);
    const { dateFrom, dateTo } = resolveRange(req);
    const staffId = req.query.staffId as string;
    if (!staffId) throw new ValidationError('staffId query parameter is required');
    const payload = await reportService.employee(staffId, dateFrom, dateTo);
    await respondWithReport(res, 'Employee Attendance Report', `employee-report-${staffId}`, format, payload as any);
  },

  async late(req: Request, res: Response) {
    const format = getFormat(req);
    const { dateFrom, dateTo } = resolveRange(req);
    const payload = await reportService.late(dateFrom, dateTo);
    await respondWithReport(res, 'Late Arrivals Report', `late-report-${dateFrom}-to-${dateTo}`, format, payload);
  },

  async earlyLeave(req: Request, res: Response) {
    const format = getFormat(req);
    const { dateFrom, dateTo } = resolveRange(req);
    const payload = await reportService.earlyLeave(dateFrom, dateTo);
    await respondWithReport(res, 'Early Leave Report', `early-leave-report-${dateFrom}-to-${dateTo}`, format, payload);
  },

  async attendancePercentage(req: Request, res: Response) {
    const format = getFormat(req);
    const { dateFrom, dateTo } = resolveRange(req);
    const payload = await reportService.attendancePercentage(dateFrom, dateTo);
    await respondWithReport(res, 'Attendance Percentage Report', `attendance-percentage-${dateFrom}-to-${dateTo}`, format, payload);
  },
};

function resolveRange(req: Request): { dateFrom: string; dateTo: string } {
  const dateFrom = req.query.dateFrom as string | undefined;
  const dateTo = req.query.dateTo as string | undefined;
  if (dateFrom && dateTo) return { dateFrom, dateTo };
  return reportService.defaultRange();
}
