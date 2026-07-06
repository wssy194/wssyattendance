import { z } from 'zod';

export const listAttendanceQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(200).default(20),
    departmentId: z.string().uuid().optional(),
    staffId: z.string().uuid().optional(),
    status: z.enum(['present', 'late', 'early_leave', 'late_and_early_leave', 'absent']).optional(),
    dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    search: z.string().optional(),
  }),
});

/** Manual attendance entry/correction by an Administrator or HR user. */
export const createManualAttendanceSchema = z.object({
  body: z.object({
    staffId: z.string().uuid(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    signIn: z.string().datetime().nullable().optional(),
    signOut: z.string().datetime().nullable().optional(),
    remarks: z.string().max(1000).nullable().optional(),
  }),
});

export const attendanceIdParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

/**
 * Tally's webhook envelope. We only strictly validate the shape we rely on
 * (data.fields is an array of {key,label,value}); the specific field keys
 * are looked up by label in webhook.service.ts because Tally auto-generates
 * field keys per-form and they aren't stable across form edits.
 */
export const tallyWebhookSchema = z.object({
  body: z.object({
    eventId: z.string(),
    eventType: z.string(),
    createdAt: z.string(),
    data: z.object({
      responseId: z.string(),
      submissionId: z.string(),
      fields: z.array(
        z.object({
          key: z.string(),
          label: z.string(),
          type: z.string(),
          value: z.unknown(),
        })
      ),
    }),
  }),
});
