/**
 * settings.controller.ts
 * -----------------------------------------------------------------------
 * Thin HTTP layer over settings.service.ts (global settings + department
 * catalogue management).
 */
import { Request, Response } from 'express';
import { settingsService } from '../services/settings.service';

function actorFrom(req: Request) {
  return { id: req.user!.sub, email: req.user!.email };
}

export const settingsController = {
  async get(_req: Request, res: Response) {
    const settings = await settingsService.get();
    res.json({ settings });
  },

  async update(req: Request, res: Response) {
    const settings = await settingsService.update(req.body, actorFrom(req));
    res.json({ settings });
  },

  async listDepartments(_req: Request, res: Response) {
    const departments = await settingsService.listDepartments();
    res.json({ departments });
  },

  async createDepartment(req: Request, res: Response) {
    const department = await settingsService.createDepartment(req.body, actorFrom(req));
    res.status(201).json({ department });
  },

  async updateDepartment(req: Request, res: Response) {
    const department = await settingsService.updateDepartment(req.params.id, req.body, actorFrom(req));
    res.json({ department });
  },

  async deleteDepartment(req: Request, res: Response) {
    await settingsService.deleteDepartment(req.params.id, actorFrom(req));
    res.status(204).send();
  },
};
