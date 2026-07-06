/**
 * department.repository.ts
 * -----------------------------------------------------------------------
 * All SQL for the `departments` table lives here. Services never write
 * SQL directly — they call these functions.
 */
import { pool } from '../config/database';
import { Department } from '../types';

function mapRow(row: any): Department {
  return {
    id: row.id,
    departmentName: row.department_name,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const departmentRepository = {
  async findAll(): Promise<Department[]> {
    const result = await pool.query('SELECT * FROM departments ORDER BY department_name ASC');
    return result.rows.map(mapRow);
  },

  async findById(id: string): Promise<Department | null> {
    const result = await pool.query('SELECT * FROM departments WHERE id = $1', [id]);
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  },

  async create(input: { departmentName: string; description?: string | null }): Promise<Department> {
    const result = await pool.query(
      `INSERT INTO departments (department_name, description) VALUES ($1, $2) RETURNING *`,
      [input.departmentName, input.description ?? null]
    );
    return mapRow(result.rows[0]);
  },

  async update(id: string, input: { departmentName?: string; description?: string | null }): Promise<Department | null> {
    const result = await pool.query(
      `UPDATE departments
       SET department_name = COALESCE($2, department_name),
           description = COALESCE($3, description)
       WHERE id = $1
       RETURNING *`,
      [id, input.departmentName ?? null, input.description ?? null]
    );
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  },

  async delete(id: string): Promise<boolean> {
    const result = await pool.query('DELETE FROM departments WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  },
};
