/**
 * staff.controller.ts
 * -----------------------------------------------------------------------
 * Thin HTTP layer over staff.service.ts.
 */
import { Request, Response } from 'express';
import { staffService } from '../services/staff.service';
import { ValidationError } from '../utils/errors';

function actorFrom(req: Request) {
  return { id: req.user!.sub, email: req.user!.email };
}

export const staffController = {
  async list(req: Request, res: Response) {
    const { page, pageSize, departmentId, active, search } = req.query as any;
    const result = await staffService.list({
      page: Number(page) || 1,
      pageSize: Number(pageSize) || 20,
      departmentId,
      active: active === undefined ? undefined : active === 'true',
      search,
    });
    res.json(result);
  },

  async getById(req: Request, res: Response) {
    const staff = await staffService.getById(req.params.id);
    res.json({ staff });
  },

  async create(req: Request, res: Response) {
    const staff = await staffService.create(req.body, actorFrom(req));
    res.status(201).json({ staff });
  },

  async update(req: Request, res: Response) {
    const staff = await staffService.update(req.params.id, req.body, actorFrom(req));
    res.json({ staff });
  },

  async activate(req: Request, res: Response) {
    const staff = await staffService.setActive(req.params.id, true, actorFrom(req));
    res.json({ staff });
  },

  async deactivate(req: Request, res: Response) {
    const staff = await staffService.setActive(req.params.id, false, actorFrom(req));
    res.json({ staff });
  },

  async remove(req: Request, res: Response) {
    await staffService.delete(req.params.id, actorFrom(req));
    res.status(204).send();
  },

  async uploadPhoto(req: Request, res: Response) {
    const file = (req as Request & { file?: Express.Multer.File }).file;
    if (!file) throw new ValidationError('No photo file was uploaded');
    const staff = await staffService.uploadPhoto(req.params.id, file.buffer, file.mimetype, actorFrom(req));
    res.json({ staff });
  },

  async regenerateQrCode(req: Request, res: Response) {
    const staff = await staffService.regenerateQrCode(req.params.id, actorFrom(req));
    res.json({ staff });
  },
};
