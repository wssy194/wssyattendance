/**
 * errorHandler.middleware.ts
 * -----------------------------------------------------------------------
 * Single place that turns thrown errors into HTTP responses. Operational
 * errors (instances of AppError) return their own status code and
 * message; anything else is treated as a bug — logged with full detail,
 * and the client gets a generic 500 so internals are never leaked.
 */
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    if (!err.isOperational) {
      logger.error('Non-operational AppError', { error: err.message, stack: err.stack });
    }
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  logger.error('Unhandled error', { error: err.message, stack: err.stack, path: req.originalUrl });
  res.status(500).json({ error: 'An unexpected error occurred. Please try again later.' });
}
