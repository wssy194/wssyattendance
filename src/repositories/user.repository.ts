/**
 * user.repository.ts
 * -----------------------------------------------------------------------
 * All SQL for the `users` table (dashboard login accounts). Distinct from
 * staff.repository.ts, which manages the employee roster that scans QR
 * codes.
 */
import { pool } from '../config/database';
import { User, UserRole } from '../types';

function mapRow(row: any): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    staffId: row.staff_id,
    isActive: row.is_active,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const userRepository = {
  async findByEmail(email: string): Promise<User | null> {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  },

  async findById(id: string): Promise<User | null> {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  },

  async create(input: { name: string; email: string; passwordHash: string; role: UserRole; staffId?: string | null }): Promise<User> {
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, staff_id)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING *`,
      [input.name, input.email.toLowerCase(), input.passwordHash, input.role, input.staffId ?? null]
    );
    return mapRow(result.rows[0]);
  },

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await pool.query('UPDATE users SET password_hash = $2 WHERE id = $1', [id, passwordHash]);
  },

  async touchLastLogin(id: string): Promise<void> {
    await pool.query('UPDATE users SET last_login_at = now() WHERE id = $1', [id]);
  },

  async list(): Promise<User[]> {
    const result = await pool.query('SELECT * FROM users ORDER BY name ASC');
    return result.rows.map(mapRow);
  },

  async setActive(id: string, isActive: boolean): Promise<void> {
    await pool.query('UPDATE users SET is_active = $2 WHERE id = $1', [id, isActive]);
  },
};
