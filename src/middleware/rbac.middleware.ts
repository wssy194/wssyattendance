/**
 * rbac.middleware.ts
 * -----------------------------------------------------------------------
 * requireRole('administrator', 'hr') only allows those roles through;
 * everyone else gets 403. Must run after requireAuth. Role hierarchy for
 * this system: administrator > hr > viewer. Administrator can do
 * everything; HR can manage staff/attendance but not system settings or
 * user accounts; Viewer is read-only (dashboard + reports).
 */
import { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';
import { UserRole } from '../types';

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    if (!allowedRoles.includes(req.user.role)) {
      throw new ForbiddenError(`This action requires one of these roles: ${allowedRoles.join(', ')}`);
    }
    next();
  };
}
