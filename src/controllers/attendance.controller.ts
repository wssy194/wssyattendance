/**
 * attendance.controller.ts
 * -----------------------------------------------------------------------
 * Thin HTTP layer over attendance.service.ts for the admin-facing
 * attendance list/detail/manual-entry endpoints. The public scan flow is
 * handled separately by webhook.controller.ts.
 */
import { Request, Response } from 'express';
import { attendanceService } from '../services/attendance.service';

export const attendanceController = {
  async list(req: Request, res: Response) {
    const { page, pageSize, departmentId, staffId, status, dateFrom, dateTo, search } = req.query as any;
    const result = await attendanceService.list(
      { departmentId, staffId, status, dateFrom, dateTo, search },
      Number(page) || 1,
      Number(pageSize) || 20
    );
    res.json(result);
  },

  async getById(req: Request, res: Response) {
    const attendance = await attendanceService.getById(req.params.id);
    res.json({ attendance });
  },

  async manualEntry(req: Request, res: Response) {
    const attendance = await attendanceService.manualEntry(req.body, { id: req.user!.sub, email: req.user!.email });
    res.status(201).json({ attendance });
  },
};
