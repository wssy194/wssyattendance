import { z } from 'zod';

const staffCore = {
  staffId: z.string().min(2).max(50).optional(), // auto-generated if omitted
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  departmentId: z.string().uuid().nullable().optional(),
  position: z.string().max(150).nullable().optional(),
  phone: z.string().max(30).nullable().optional(),
  email: z.string().email().nullable().optional(),
};

export const createStaffSchema = z.object({
  body: z.object(staffCore),
});

export const updateStaffSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    ...staffCore,
    firstName: staffCore.firstName.optional(),
    lastName: staffCore.lastName.optional(),
    active: z.boolean().optional(),
  }),
});

export const staffIdParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export const listStaffQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(200).default(20),
    departmentId: z.string().uuid().optional(),
    active: z.enum(['true', 'false']).optional(),
    search: z.string().optional(),
  }),
});

export type CreateStaffInput = z.infer<typeof createStaffSchema>['body'];
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>['body'];
