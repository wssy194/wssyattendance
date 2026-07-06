/**
 * roles.seeder.ts
 * -----------------------------------------------------------------------
 * Seeds the `roles` table with the three system roles and their default
 * permission maps. Idempotent (ON CONFLICT DO NOTHING) so it's safe to
 * re-run.
 */
import { pool } from '../../config/database';
import { logger } from '../../utils/logger';

const ROLES = [
  {
    role_name: 'administrator',
    description: 'Full access: staff, attendance, settings, users, reports, audit log.',
    permissions: {
      staff: ['read', 'write', 'delete'],
      attendance: ['read', 'write'],
      settings: ['read', 'write'],
      users: ['read', 'write'],
      reports: ['read', 'export'],
      audit_logs: ['read'],
    },
  },
  {
    role_name: 'hr',
    description: 'Manages staff and attendance records; cannot change system settings or user accounts.',
    permissions: {
      staff: ['read', 'write'],
      attendance: ['read', 'write'],
      settings: ['read'],
      reports: ['read', 'export'],
    },
  },
  {
    role_name: 'viewer',
    description: 'Read-only access to the dashboard and reports.',
    permissions: {
      staff: ['read'],
      attendance: ['read'],
      settings: ['read'],
      reports: ['read'],
    },
  },
];

export async function seedRoles(): Promise<void> {
  for (const role of ROLES) {
    await pool.query(
      `INSERT INTO roles (role_name, description, permissions)
       VALUES ($1, $2, $3)
       ON CONFLICT (role_name) DO UPDATE SET description = EXCLUDED.description, permissions = EXCLUDED.permissions`,
      [role.role_name, role.description, JSON.stringify(role.permissions)]
    );
  }
  logger.info('Seeded roles');
}
