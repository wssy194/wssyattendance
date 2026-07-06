/**
 * auth.middleware.ts
 * -----------------------------------------------------------------------
 * Verifies the `Authorization: Bearer <token>` header and attaches the
 * decoded payload to `req.user`. Downstream RBAC middleware and
 * controllers rely on `req.user` being present after this runs.
 */
import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken, AccessTokenPayload } from '../utils/jwt';
import { UnauthorizedError } from '../utils/errors';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or malformed Authorization header');
  }
  const token = header.slice('Bearer '.length);
  req.user = verifyAccessToken(token);
  next();
}
