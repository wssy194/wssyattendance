/**
 * app.ts
 * -----------------------------------------------------------------------
 * Builds and configures the Express application. Kept separate from
 * server.ts so tests can import `app` and drive it with supertest
 * without binding a real network port.
 */
import 'express-async-errors'; // must be imported before any routes are registered
import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { logger } from './utils/logger';
import routes from './routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.middleware';
import { generalRateLimiter } from './middleware/rateLimiter.middleware';

export function createApp(): Express {
  const app = express();

  // Security headers.
  app.use(helmet());

  // CORS — only the configured frontend origin(s) may call the API with credentials.
  app.use(
    cors({
      origin: env.corsAllowedOrigins,
      credentials: true,
    })
  );

  app.use(compression());
  app.use(cookieParser());

  // Capture the raw request body (needed to verify the Tally webhook's
  // HMAC signature) while still parsing JSON normally for every route.
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );
  app.use(express.urlencoded({ extended: true }));

  app.use(
    morgan(env.isProduction ? 'combined' : 'dev', {
      stream: { write: (message: string) => logger.info(message.trim()) },
    })
  );

  app.use(generalRateLimiter);

  app.use('/api', routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
