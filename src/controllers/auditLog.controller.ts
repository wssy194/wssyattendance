/**
 * auditLog.controller.ts
 * -----------------------------------------------------------------------
 * Read-only paginated audit trail, restricted to Administrators (wired in
 * routes/auditLog.routes.ts).
 */
import { Request, Response } from 'express';
import { auditLogRepository } from '../repositories/auditLog.repository';

export const auditLogController = {
  async list(req: Request, res: Response) {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 25;
    const result = await auditLogRepository.list(page, pageSize);
    res.json({ ...result, page, pageSize });
  },
};
