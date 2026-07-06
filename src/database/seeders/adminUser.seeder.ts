/**
 * adminUser.seeder.ts
 * -----------------------------------------------------------------------
 * Creates the first Administrator login so there's a way into the
 * dashboard on a fresh database. Reads credentials from env so the
 * password is never hardcoded in source control; falls back to a
 * clearly-labelled default for local development only.
 *
 * IMPORTANT: change this password immediately after first login in any
 * real deployment (see backend/README.md — "First login").
 */
import { pool } from '../../config/database';
import { hashPassword } from '../../utils/password';
import { logger } from '../../utils/logger';

const DEFAULT_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@preciousschool.edu';
const DEFAULT_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!';
const DEFAULT_ADMIN_NAME = process.env.SEED_ADMIN_NAME ?? 'System Administrator';

export async function seedAdminUser(): Promise<void> {
  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [DEFAULT_ADMIN_EMAIL.toLowerCase()]);
  if (existing.rows.length > 0) {
    logger.info('Admin user already exists, skipping seed');
    return;
  }

  const passwordHash = await hashPassword(DEFAULT_ADMIN_PASSWORD);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'administrator')`,
    [DEFAULT_ADMIN_NAME, DEFAULT_ADMIN_EMAIL.toLowerCase(), passwordHash]
  );

  logger.info('Seeded default administrator account', { email: DEFAULT_ADMIN_EMAIL });
  if (!process.env.SEED_ADMIN_PASSWORD) {
    // eslint-disable-next-line no-console
    console.warn(
      `\n⚠️  No SEED_ADMIN_PASSWORD set — created admin with the default password "${DEFAULT_ADMIN_PASSWORD}".\n` +
        `   Log in and change it immediately via POST /api/auth/change-password.\n`
    );
  }
}
