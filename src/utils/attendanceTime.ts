/**
 * attendanceTime.ts
 * -----------------------------------------------------------------------
 * Pure, side-effect-free time math for the attendance business rules.
 * Kept separate from services/attendance.service.ts so it can be unit
 * tested with plain Date objects and no database/HTTP involved.
 *
 * All business-rule times ("07:30", "16:00", grace period) come from the
 * `settings` table at call time — never hardcoded — so an admin changing
 * office hours in the dashboard takes effect immediately.
 */
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

export interface BusinessHours {
  officeStart: string; // "HH:mm", 24-hour
  officeEnd: string; // "HH:mm"
  gracePeriodMinutes: number;
  timezone: string; // IANA tz, e.g. "Africa/Accra"
}

/** Combines a "HH:mm" string with a given calendar date, in the given timezone. */
function timeStringToDateInTz(dateOnly: Date, hhmm: string, timezone: string): Date {
  const [hours, minutes] = hhmm.split(':').map(Number);
  const dayString = formatInTimeZone(dateOnly, timezone, 'yyyy-MM-dd');
  // Build an ISO-like local wall-clock string then reinterpret it in the target zone.
  const localIso = `${dayString}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
  return fromZonedTime(localIso, timezone);
}

/**
 * Determines whether a sign-in timestamp counts as "late".
 * Late = sign-in strictly after (officeStart + gracePeriodMinutes).
 */
export function isLateSignIn(signInAt: Date, hours: BusinessHours): boolean {
  const deadline = timeStringToDateInTz(signInAt, hours.officeStart, hours.timezone);
  deadline.setMinutes(deadline.getMinutes() + hours.gracePeriodMinutes);
  return signInAt.getTime() > deadline.getTime();
}

/**
 * Determines whether a sign-out timestamp counts as "early leave".
 * Early leave = sign-out strictly before officeEnd (no grace period on exit).
 */
export function isEarlyLeave(signOutAt: Date, hours: BusinessHours): boolean {
  const officeEndAt = timeStringToDateInTz(signOutAt, hours.officeEnd, hours.timezone);
  return signOutAt.getTime() < officeEndAt.getTime();
}

/** Decimal hours worked between two timestamps, rounded to 2 decimal places. Never negative. */
export function calculateHoursWorked(signInAt: Date, signOutAt: Date): number {
  const ms = signOutAt.getTime() - signInAt.getTime();
  if (ms <= 0) return 0;
  const hours = ms / (1000 * 60 * 60);
  return Math.round(hours * 100) / 100;
}

/** Formats decimal hours as "8 Hours 30 Minutes" for reports/UI. */
export function formatHoursWorked(decimalHours: number): string {
  const totalMinutes = Math.round(decimalHours * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const hoursPart = `${hours} Hour${hours === 1 ? '' : 's'}`;
  const minutesPart = `${minutes} Minute${minutes === 1 ? '' : 's'}`;
  return `${hoursPart} ${minutesPart}`;
}

export type ComputedStatus = 'present' | 'late' | 'early_leave' | 'late_and_early_leave';

/** Combines the late/early-leave flags into the final attendance status. */
export function computeStatus(wasLate: boolean, wasEarlyLeave: boolean): ComputedStatus {
  if (wasLate && wasEarlyLeave) return 'late_and_early_leave';
  if (wasLate) return 'late';
  if (wasEarlyLeave) return 'early_leave';
  return 'present';
}

/** Returns the calendar date (YYYY-MM-DD) for a timestamp in the school's timezone. */
export function toSchoolDate(timestamp: Date, timezone: string): string {
  return formatInTimeZone(timestamp, timezone, 'yyyy-MM-dd');
}
