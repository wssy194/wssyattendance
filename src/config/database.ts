/**
 * database.ts
 * -----------------------------------------------------------------------
 * Shared `pg` connection pool used by every repository. We talk to
 * Supabase's Postgres instance directly over `DATABASE_URL` (rather than
 * only through the Supabase JS client) so repositories can use full SQL —
 * transactions, joins, window functions for reports — without being
 * limited to the PostgREST query surface.
 *
 * `supabaseAdmin` (service-role client) is kept separate and only used for
 * Storage (photo/QR/logo uploads) and, if needed, Supabase Auth admin
 * operations — never for querying application tables.
 */
import { Pool, PoolClient } from 'pg';
import { createClient } from '@supabase/supabase-js';
import { env } from './env';
import { logger } from '../utils/logger';

export const pool = new Pool({
  connectionString: env.databaseUrl,
  // Supabase requires SSL; reject unauthorized is disabled because Supabase's
  // pooled connection uses a certificate not always in the default CA store.
  ssl: env.isProduction ? { rejectUnauthorized: false } : undefined,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  logger.error('Unexpected Postgres pool error', { error: err.message });
});

/** Service-role Supabase client — Storage uploads only. Never used for table queries. */
export const supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/**
 * Runs `fn` inside a single transaction. Commits on success, rolls back and
 * rethrows on any error. Use for any operation that writes to more than one
 * table (e.g. attendance write + audit log write).
 */
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (err) {
    logger.error('Database connection check failed', { error: (err as Error).message });
    return false;
  }
}
