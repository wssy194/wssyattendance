/**
 * logger.ts
 * -----------------------------------------------------------------------
 * Centralised structured logger. Console-only by default (Railway/Render
 * both capture stdout automatically); swap in a file/HTTP transport here
 * if a dedicated log aggregator is added later without touching call
 * sites elsewhere in the app.
 */
import winston from 'winston';

const isProduction = process.env.NODE_ENV === 'production';

export const logger = winston.createLogger({
  level: isProduction ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    isProduction ? winston.format.json() : winston.format.combine(winston.format.colorize(), winston.format.simple())
  ),
  transports: [new winston.transports.Console()],
});
