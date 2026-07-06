/**
 * scheduler.service.ts
 * -----------------------------------------------------------------------
 * Registers node-cron jobs that email the daily/weekly/monthly attendance
 * reports to the administrator, satisfying the "Email Daily/Weekly/Monthly
 * Report" notification requirement without needing an external scheduler.
 * Runs in the same process as the API server (fine at this scale; move to
 * a separate worker/cron dyno if the school grows significantly).
 */
import cron from 'node-cron';
import { reportService } from './report.service';
import { notificationService } from './notification.service';
import { toExcelBuffer } from '../utils/export';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export function registerScheduledJobs(): void {
  if (!env.adminNotificationEmail) {
    logger.warn('ADMIN_NOTIFICATION_EMAIL not set — scheduled report emails are disabled');
    return;
  }

  // Daily report — every weekday at 17:00 server time.
  cron.schedule('0 17 * * 1-5', async () => {
    try {
      const { date, records } = await reportService.daily();
      const buffer = await toExcelBuffer(records as Record<string, unknown>[], 'Daily Report');
      await notificationService.sendReport(
        env.adminNotificationEmail,
        `Daily Attendance Report — ${date}`,
        `<p>Attached is the attendance report for ${date}.</p>`,
        { filename: `daily-report-${date}.xlsx`, content: buffer }
      );
      logger.info('Daily report email sent', { date });
    } catch (err) {
      logger.error('Failed to send daily report email', { error: (err as Error).message });
    }
  });

  // Weekly report — every Friday at 17:30 server time.
  cron.schedule('30 17 * * 5', async () => {
    try {
      const { dateFrom, dateTo, records } = await reportService.weekly();
      const buffer = await toExcelBuffer(records as Record<string, unknown>[], 'Weekly Report');
      await notificationService.sendReport(
        env.adminNotificationEmail,
        `Weekly Attendance Report — ${dateFrom} to ${dateTo}`,
        `<p>Attached is the attendance report for ${dateFrom} to ${dateTo}.</p>`,
        { filename: `weekly-report-${dateFrom}.xlsx`, content: buffer }
      );
      logger.info('Weekly report email sent', { dateFrom, dateTo });
    } catch (err) {
      logger.error('Failed to send weekly report email', { error: (err as Error).message });
    }
  });

  // Monthly report — 08:00 on the 1st of every month.
  cron.schedule('0 8 1 * *', async () => {
    try {
      const { dateFrom, dateTo, records } = await reportService.monthly();
      const buffer = await toExcelBuffer(records as Record<string, unknown>[], 'Monthly Report');
      await notificationService.sendReport(
        env.adminNotificationEmail,
        `Monthly Attendance Report — ${dateFrom.slice(0, 7)}`,
        `<p>Attached is the attendance report for ${dateFrom} to ${dateTo}.</p>`,
        { filename: `monthly-report-${dateFrom.slice(0, 7)}.xlsx`, content: buffer }
      );
      logger.info('Monthly report email sent', { month: dateFrom.slice(0, 7) });
    } catch (err) {
      logger.error('Failed to send monthly report email', { error: (err as Error).message });
    }
  });

  logger.info('Scheduled report jobs registered (daily, weekly, monthly)');
}
