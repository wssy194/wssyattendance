import { z } from 'zod';

export const updateSettingsSchema = z.object({
  body: z.object({
    officeStart: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm 24-hour format').optional(),
    officeEnd: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm 24-hour format').optional(),
    gracePeriod: z.coerce.number().int().min(0).max(120).optional(),
    schoolName: z.string().min(1).max(200).optional(),
    timezone: z.string().min(1).max(100).optional(),
  }),
});

export const createDepartmentSchema = z.object({
  body: z.object({
    departmentName: z.string().min(1).max(150),
    description: z.string().max(1000).nullable().optional(),
  }),
});

export const updateDepartmentSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    departmentName: z.string().min(1).max(150).optional(),
    description: z.string().max(1000).nullable().optional(),
  }),
});
