/**
 * server.ts
 * -----------------------------------------------------------------------
 * Process entrypoint. Verifies the database is reachable, starts the
 * Express server, and registers scheduled report-email jobs. Handles
 * graceful shutdown on SIGTERM/SIGINT (important on Railway/Render, which
 * send SIGTERM before restarting/scaling down).
 */
import { createApp } from './app';
import { env } from './config/env';
import { checkDatabaseConnection, pool } from './config/database';
import { logger } from './utils/logger';
import { registerScheduledJobs } from './services/scheduler.service';

async function main() {
  const dbOk = await checkDatabaseConnection();
  if (!dbOk) {
    logger.error('Could not connect to the database. Check DATABASE_URL. Exiting.');
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`Attendance API listening on port ${env.port} (${env.nodeEnv})`);
  });

  registerScheduledJobs();

  const shutdown = (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await pool.end();
      logger.info('Server closed. Goodbye.');
      process.exit(0);
    });
    // Force-exit if graceful shutdown hangs.
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  logger.error('Fatal error during startup', { error: err instanceof Error ? err.message : err });
  process.exit(1);
});
