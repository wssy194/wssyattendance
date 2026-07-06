/**
 * notification.service.ts
 * -----------------------------------------------------------------------
 * All outbound email lives here: invalid-scan alerts to the administrator,
 * and daily/weekly/monthly report delivery (triggered by node-cron jobs
 * registered in server.ts).
 *
 * Uses nodemailer with the SMTP credentials from env. If SMTP is not
 * configured (e.g. local development), emails are logged instead of sent
 * so the rest of the app keeps working without a mail server.
 */
import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../utils/logger';

const transporter =
  env.smtpHost && env.smtpUser && env.smtpPassword
    ? nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpPort === 465,
        auth: { user: env.smtpUser, pass: env.smtpPassword },
      })
    : null;

async function sendMail(to: string, subject: string, html: string, attachments?: { filename: string; content: Buffer }[]) {
  if (!transporter || !to) {
    logger.info('Email not sent (SMTP not configured or no recipient) — logging instead', { to, subject });
    return;
  }
  await transporter.sendMail({
    from: `"${env.smtpFromName}" <${env.smtpUser}>`,
    to,
    subject,
    html,
    attachments,
  });
}

export const notificationService = {
  async notifyInvalidScan(qrCodePayload: string): Promise<void> {
    logger.warn('Invalid QR scan attempted', { qrCodePayload });
    await sendMail(
      env.adminNotificationEmail,
      'Attendance Alert: Invalid Staff QR Code Scanned',
      `<p>An attendance scan was attempted with a QR code that does not match any staff member.</p>
       <p>Token: <code>${qrCodePayload}</code></p>
       <p>Time: ${new Date().toISOString()}</p>`
    );
  },

  async sendReport(recipient: string, subject: string, html: string, attachment?: { filename: string; content: Buffer }): Promise<void> {
    await sendMail(recipient, subject, html, attachment ? [attachment] : undefined);
  },
};
