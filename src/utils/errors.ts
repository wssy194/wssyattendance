/**
 * errors.ts
 * -----------------------------------------------------------------------
 * A small hierarchy of typed application errors. Services/repositories
 * throw these instead of generic `Error`s; the global error-handling
 * middleware (see middleware/errorHandler.ts) inspects `statusCode` to
 * decide the HTTP response, so business logic never has to know about
 * Express `res` objects.
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 500, details?: unknown) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.isOperational = true; // expected error, safe to show message to client
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

/** 400 — malformed or invalid input (failed Zod validation, bad payload shape). */
export class ValidationError extends AppError {
  constructor(message = 'Invalid input', details?: unknown) {
    super(message, 400, details);
  }
}

/** 401 — missing/invalid/expired credentials. */
export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401);
  }
}

/** 403 — authenticated, but not allowed to perform this action (RBAC). */
export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403);
  }
}

/** 404 — the requested resource does not exist. */
export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
  }
}

/** 409 — the request conflicts with current state (e.g. duplicate attendance scan). */
export class ConflictError extends AppError {
  constructor(message = 'Conflict', details?: unknown) {
    super(message, 409, details);
  }
}

/** 429 — rate limit exceeded. */
export class TooManyRequestsError extends AppError {
  constructor(message = 'Too many requests') {
    super(message, 429);
  }
}
