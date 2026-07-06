/**
 * dashboard.controller.ts
 * -----------------------------------------------------------------------
 * Thin HTTP layer over dashboard.service.ts.
 */
import { Request, Response } from 'express';
import { dashboardService } from '../services/dashboard.service';

export const dashboardController = {
  async summary(_req: Request, res: Response) {
    const summary = await dashboardService.getSummary();
    res.json(summary);
  },
};
