/**
 * validate.middleware.ts
 * -----------------------------------------------------------------------
 * Validates req.{body,params,query} against a Zod schema shaped like
 * { body?, params?, query? }. On success, replaces req.body/params/query
 * with the parsed (and coerced/defaulted) values. On failure, throws a
 * ValidationError with the full list of Zod issues attached, which the
 * global error handler turns into a 400 with field-level detail.
 */
import { NextFunction, Request, Response } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { ValidationError } from '../utils/errors';

export function validate(schema: AnyZodObject) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse({ body: req.body, params: req.params, query: req.query });
      if (parsed.body) req.body = parsed.body;
      if (parsed.params) req.params = parsed.params;
      if (parsed.query) req.query = parsed.query;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        throw new ValidationError(
          'Request validation failed',
          err.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }))
        );
      }
      throw err;
    }
  };
}
