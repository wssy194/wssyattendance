/**
 * auth.controller.ts
 * -----------------------------------------------------------------------
 * Thin HTTP layer over auth.service.ts. Access tokens go in the JSON
 * response body (frontend keeps them in memory); refresh tokens are set
 * as an httpOnly, secure, sameSite cookie so they're inaccessible to
 * client-side JS (mitigates XSS token theft).
 */
import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { env } from '../config/env';

const REFRESH_COOKIE_NAME = 'attendance_refresh_token';
const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'lax' as const,
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days, mirrors JWT_REFRESH_EXPIRES_IN default
};

export const authController = {
  async login(req: Request, res: Response) {
    const { email, password } = req.body;
    const ip = req.ip;
    const { user, accessToken, refreshToken } = await authService.login(email, password, ip);
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, REFRESH_COOKIE_OPTIONS);
    res.json({ user, accessToken });
  },

  async refresh(req: Request, res: Response) {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!token) {
      res.status(401).json({ error: 'No refresh token provided' });
      return;
    }
    const { user, accessToken } = await authService.refresh(token);
    res.json({ user, accessToken });
  },

  async logout(_req: Request, res: Response) {
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    res.json({ message: 'Logged out successfully' });
  },

  async changePassword(req: Request, res: Response) {
    const { currentPassword, newPassword } = req.body;
    await authService.changePassword(req.user!.sub, currentPassword, newPassword);
    res.json({ message: 'Password updated successfully' });
  },

  async me(req: Request, res: Response) {
    res.json({ user: req.user });
  },
};
