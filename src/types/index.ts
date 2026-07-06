/**
 * types/index.ts
 * -----------------------------------------------------------------------
 * Shared domain types. Repositories return these; services operate on
 * these; controllers serialize these to JSON. Keeping them in one place
 * avoids the frontend/backend drifting on field names.
 */

export type UserRole = 'administrator' | 'hr' | 'viewer';

export type AttendanceStatus = 'present' | 'late' | 'early_leave' | 'late_and_early_leave' | 'absent';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  staffId: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SafeUser = Omit<User, 'passwordHash'>;

export interface Department {
  id: string;
  departmentName: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Staff {
  id: string;
  staffId: string;
  firstName: string;
  lastName: string;
  departmentId: string | null;
  position: string | null;
  phone: string | null;
  email: string | null;
  photoUrl: string | null;
  qrCodeUrl: string | null;
  qrCodePayload: string | null;
  active: boolean;
  lastScanAt: string | null;
  lastStatus: AttendanceStatus | null;
  createdAt: string;
  updatedAt: string;
  // Populated by joined queries (staff.repository.findWithDepartment)
  departmentName?: string | null;
}

export interface Attendance {
  id: string;
  staffId: string;
  date: string; // YYYY-MM-DD
  signIn: string | null;
  signOut: string | null;
  hoursWorked: number | null;
  status: AttendanceStatus;
  signature: string | null;
  latitude: number | null;
  longitude: number | null;
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
  // Populated by joined queries
  staffFullName?: string;
  staffCode?: string;
  departmentName?: string | null;
}

export interface Settings {
  officeStart: string; // "HH:mm"
  officeEnd: string;
  gracePeriod: number; // minutes
  schoolName: string;
  schoolLogoUrl: string | null;
  timezone: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  userId: string | null;
  userLabel: string | null;
  action: string;
  description: string | null;
  ipAddress: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

/** Raw payload Tally sends to the webhook. Field names come from the Tally form's field labels/keys. */
export interface TallyWebhookPayload {
  eventId: string;
  eventType: string;
  createdAt: string;
  data: {
    responseId: string;
    submissionId: string;
    fields: Array<{
      key: string;
      label: string;
      type: string;
      value: unknown;
    }>;
  };
}

/** Normalized fields we actually need after parsing a Tally payload. */
export interface ParsedScanPayload {
  qrCodePayload: string;
  signature: string | null;
  latitude: number | null;
  longitude: number | null;
  timestamp: Date;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AttendanceFilters {
  departmentId?: string;
  staffId?: string;
  status?: AttendanceStatus;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
}
