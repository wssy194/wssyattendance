/**
 * seed.ts
 * -----------------------------------------------------------------------
 * Runs all seeders in dependency order (roles/departments have no
 * dependencies; the admin user doesn't strictly depend on either, but
 * runs last so its log message is the most visible thing in the output).
 *
 * Run with: npm run seed
 */
import { pool } from '../config/database';
import { logger } from '../utils/logger';
import { seedRoles } from './seeders/roles.seeder';
import { seedDepartments } from './seeders/departments.seeder';
import { seedAdminUser } from './seeders/adminUser.seeder';

async function seed(): Promise<void> {
  await seedRoles();
  await seedDepartments();
  await seedAdminUser();
  logger.info('Database seeding complete.');
}

seed()
  .then(() => pool.end())
  .catch(async (err) => {
    logger.error('Seeding failed', { error: err.message });
    await pool.end();
    process.exit(1);
  });
