/**
 * departments.seeder.ts
 * -----------------------------------------------------------------------
 * Seeds a starter set of departments so the admin UI isn't empty on first
 * login. Safe to re-run (ON CONFLICT DO NOTHING on the unique department
 * name).
 */
import { pool } from '../../config/database';
import { logger } from '../../utils/logger';

const DEPARTMENTS = [
  { department_name: 'Administration', description: 'School leadership and administrative staff.' },
  { department_name: 'Primary School', description: 'Primary school teaching staff.' },
  { department_name: 'Secondary School', description: 'Secondary school teaching staff.' },
  { department_name: 'Finance', description: 'Accounts and bursary staff.' },
  { department_name: 'Facilities & Security', description: 'Groundskeeping, maintenance, and security staff.' },
];

export async function seedDepartments(): Promise<void> {
  for (const dept of DEPARTMENTS) {
    await pool.query(
      `INSERT INTO departments (department_name, description) VALUES ($1, $2)
       ON CONFLICT (department_name) DO NOTHING`,
      [dept.department_name, dept.description]
    );
  }
  logger.info('Seeded departments');
}
