/**
 * jwt.ts
 * -----------------------------------------------------------------------
 * Thin wrapper around jsonwebtoken. Access tokens are short-lived and sent
 * on every request (Authorization: Bearer <token>); refresh tokens are
 * long-lived, stored as an httpOnly cookie, and only ever sent to
 * POST /api/auth/refresh to mint a new access token.
 */
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UnauthorizedError } from './errors';

export interface AccessTokenPayload {
  sub: string; // user id
  role: 'administrator' | 'hr' | 'viewer';
  email: string;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenVersion?: number;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, env.jwtRefreshSecret, { expiresIn: env.jwtRefreshExpiresIn });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    return jwt.verify(token, env.jwtSecret) as AccessTokenPayload;
  } catch {
    throw new UnauthorizedError('Invalid or expired access token');
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  try {
    return jwt.verify(token, env.jwtRefreshSecret) as RefreshTokenPayload;
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }
}
