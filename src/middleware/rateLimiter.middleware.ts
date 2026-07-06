/**
 * rateLimiter.middleware.ts
 * -----------------------------------------------------------------------
 * Applies a stricter rate limit to authentication endpoints (login,
 * refresh) to slow down credential-stuffing / brute-force attempts. A
 * looser general limiter protects the rest of the API from abuse without
 * getting in the way of normal dashboard usage.
 */
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

export const authRateLimiter = rateLimit({
  windowMs: env.authRateLimitWindowMinutes * 60 * 1000,
  max: env.authRateLimitMaxAttempts,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

export const generalRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' },
});

/** Slightly looser limiter for the public webhook endpoint (Tally retries on failure). */
export const webhookRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many webhook requests.' },
});
