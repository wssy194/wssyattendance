/**
 * attendance.service.ts
 * -----------------------------------------------------------------------
 * The heart of the system. Implements the attendance rules exactly as
 * specified:
 *
 *   1. Validate the staff member exists and is active.
 *   2. If no attendance record exists for today -> create one (sign-in),
 *      status = late/present based on office hours + grace period.
 *   3. If a record exists and sign_out is empty -> record sign-out,
 *      calculate hours worked, determine early-leave, update status.
 *   4. If both sign_in and sign_out already exist -> reject (duplicate).
 *
 * This file has no knowledge of HTTP or Tally — it receives a normalized
 * `ParsedScanPayload` and returns a domain result. That keeps it usable
 * from the webhook, a manual "kiosk" endpoint, or tests, without
 * duplicating the rules.
 */
import { withTransaction } from '../config/database';
import { attendanceRepository } from '../repositories/attendance.repository';
import { staffRepository } from '../repositories/staff.repository';
import { settingsRepository } from '../repositories/settings.repository';
import { auditLogRepository } from '../repositories/auditLog.repository';
import { Attendance, AttendanceFilters, ParsedScanPayload } from '../types';
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { calculateHoursWorked, computeStatus, isEarlyLeave, isLateSignIn, toSchoolDate } from '../utils/attendanceTime';
import { notificationService } from './notification.service';

export type ScanResult =
  | { action: 'sign_in'; attendance: Attendance }
  | { action: 'sign_out'; attendance: Attendance };

export const attendanceService = {
  /**
   * Processes one QR scan (from the Tally webhook or any future scan
   * source). Throws NotFoundError / ForbiddenError / ConflictError for the
   * three rejection cases in the spec; the webhook controller catches
   * these and responds appropriately while still returning 200 to Tally
   * (Tally does not need — and should not receive — our business-rule
   * errors as webhook delivery failures).
   */
  async processScan(payload: ParsedScanPayload): Promise<ScanResult> {
    const staff = await staffRepository.findByQrPayload(payload.qrCodePayload);
    if (!staff) {
      await notificationService.notifyInvalidScan(payload.qrCodePayload);
      throw new NotFoundError('Staff ID does not exist');
    }
    if (!staff.active) {
      throw new ForbiddenError('This staff account is inactive');
    }

    const settings = await settingsRepository.get();
    const businessHours = {
      officeStart: settings.officeStart,
      officeEnd: settings.officeEnd,
      gracePeriodMinutes: settings.gracePeriod,
      timezone: settings.timezone,
    };

    const today = toSchoolDate(payload.timestamp, settings.timezone);

    return withTransaction(async (client) => {
      const existing = await attendanceRepository.findByStaffAndDate(staff.id, today, client);

      if (!existing) {
        // Rule: no attendance today -> this scan is a sign-in.
        const late = isLateSignIn(payload.timestamp, businessHours);
        const status = computeStatus(late, false);
        const attendance = await attendanceRepository.createSignIn(
          {
            staffId: staff.id,
            date: today,
            signIn: payload.timestamp,
            status,
            signature: payload.signature,
            latitude: payload.latitude,
            longitude: payload.longitude,
          },
          client
        );
        await staffRepository.updateLastScan(staff.id, payload.timestamp, status);
        await auditLogRepository.record({
          action: 'ATTENDANCE_SIGN_IN',
          description: `${staff.firstName} ${staff.lastName} signed in`,
          metadata: { staffId: staff.id, status },
        });
        return { action: 'sign_in', attendance };
      }

      if (existing.signIn && !existing.signOut) {
        // Rule: attendance exists, sign-out empty -> this scan is a sign-out.
        const hoursWorked = calculateHoursWorked(new Date(existing.signIn), payload.timestamp);
        const early = isEarlyLeave(payload.timestamp, businessHours);
        const wasLate = existing.status === 'late' || existing.status === 'late_and_early_leave';
        const status = computeStatus(wasLate, early);
        const attendance = await attendanceRepository.recordSignOut(
          existing.id,
          { signOut: payload.timestamp, hoursWorked, status },
          client
        );
        await staffRepository.updateLastScan(staff.id, payload.timestamp, status);
        await auditLogRepository.record({
          action: 'ATTENDANCE_SIGN_OUT',
          description: `${staff.firstName} ${staff.lastName} signed out`,
          metadata: { staffId: staff.id, status, hoursWorked },
        });
        return { action: 'sign_out', attendance };
      }

      // Rule: both sign_in and sign_out already exist -> reject duplicate.
      throw new ConflictError('Attendance already completed for today; duplicate scan rejected');
    });
  },

  /** Paginated, filterable attendance listing for the admin UI. */
  async list(filters: AttendanceFilters, page: number, pageSize: number) {
    return attendanceRepository.list(filters, page, pageSize);
  },

  async getById(id: string) {
    const attendance = await attendanceRepository.findById(id);
    if (!attendance) throw new NotFoundError('Attendance record not found');
    return attendance;
  },

  /**
   * Administrator/HR manual correction or backfill entry. Recomputes
   * hours worked and status from whatever sign-in/out values are given,
   * using the same rules as an automatic scan, so manual entries stay
   * consistent with QR-scanned ones.
   */
  async manualEntry(
    input: { staffId: string; date: string; signIn: string | null | undefined; signOut: string | null | undefined; remarks: string | null | undefined },
    actor: { id: string; email: string }
  ) {
    const staff = await staffRepository.findById(input.staffId);
    if (!staff) throw new NotFoundError('Staff member not found');

    const settings = await settingsRepository.get();
    const businessHours = {
      officeStart: settings.officeStart,
      officeEnd: settings.officeEnd,
      gracePeriodMinutes: settings.gracePeriod,
      timezone: settings.timezone,
    };

    const signInAt = input.signIn ? new Date(input.signIn) : null;
    const signOutAt = input.signOut ? new Date(input.signOut) : null;

    const wasLate = signInAt ? isLateSignIn(signInAt, businessHours) : false;
    const wasEarly = signOutAt ? isEarlyLeave(signOutAt, businessHours) : false;
    const status = computeStatus(wasLate, wasEarly);
    const hoursWorked = signInAt && signOutAt ? calculateHoursWorked(signInAt, signOutAt) : null;

    const attendance = await attendanceRepository.upsertManual({
      staffId: input.staffId,
      date: input.date,
      signIn: signInAt,
      signOut: signOutAt,
      hoursWorked,
      status,
      remarks: input.remarks ?? null,
    });

    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: 'ATTENDANCE_MANUAL_ENTRY',
      description: `${actor.email} recorded a manual attendance entry for ${staff.firstName} ${staff.lastName} on ${input.date}`,
    });

    return attendance;
  },
};
