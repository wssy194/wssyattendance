/**
 * staff.repository.ts
 * -----------------------------------------------------------------------
 * All SQL for the `staff` table, including the joined "with department
 * name" query used by the admin UI's staff list/search.
 */
import { pool } from '../config/database';
import { AttendanceStatus, PaginatedResult, Staff } from '../types';

function mapRow(row: any): Staff {
  return {
    id: row.id,
    staffId: row.staff_id,
    firstName: row.first_name,
    lastName: row.last_name,
    departmentId: row.department_id,
    position: row.position,
    phone: row.phone,
    email: row.email,
    photoUrl: row.photo_url,
    qrCodeUrl: row.qr_code_url,
    qrCodePayload: row.qr_code_payload,
    active: row.active,
    lastScanAt: row.last_scan_at,
    lastStatus: row.last_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    departmentName: row.department_name ?? undefined,
  };
}

export interface ListStaffOptions {
  page: number;
  pageSize: number;
  departmentId?: string;
  active?: boolean;
  search?: string;
}

export const staffRepository = {
  async list(opts: ListStaffOptions): Promise<PaginatedResult<Staff>> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (opts.departmentId) {
      values.push(opts.departmentId);
      conditions.push(`s.department_id = $${values.length}`);
    }
    if (opts.active !== undefined) {
      values.push(opts.active);
      conditions.push(`s.active = $${values.length}`);
    }
    if (opts.search) {
      values.push(`%${opts.search.toLowerCase()}%`);
      conditions.push(
        `(LOWER(s.first_name) LIKE $${values.length} OR LOWER(s.last_name) LIKE $${values.length} OR LOWER(s.staff_id) LIKE $${values.length} OR LOWER(COALESCE(s.email, '')) LIKE $${values.length})`
      );
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (opts.page - 1) * opts.pageSize;

    const countResult = await pool.query(`SELECT COUNT(*)::int AS total FROM staff s ${whereClause}`, values);
    const total = countResult.rows[0].total as number;

    values.push(opts.pageSize, offset);
    const dataResult = await pool.query(
      `SELECT s.*, d.department_name
       FROM staff s
       LEFT JOIN departments d ON d.id = s.department_id
       ${whereClause}
       ORDER BY s.first_name ASC, s.last_name ASC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );

    return {
      items: dataResult.rows.map(mapRow),
      total,
      page: opts.page,
      pageSize: opts.pageSize,
      totalPages: Math.max(1, Math.ceil(total / opts.pageSize)),
    };
  },

  async findById(id: string): Promise<Staff | null> {
    const result = await pool.query(
      `SELECT s.*, d.department_name FROM staff s LEFT JOIN departments d ON d.id = s.department_id WHERE s.id = $1`,
      [id]
    );
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  },

  async findByStaffCode(staffId: string): Promise<Staff | null> {
    const result = await pool.query('SELECT * FROM staff WHERE staff_id = $1', [staffId]);
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  },

  /** Used by the webhook: looks up staff by the opaque QR payload token, not the human-readable code. */
  async findByQrPayload(qrCodePayload: string): Promise<Staff | null> {
    const result = await pool.query('SELECT * FROM staff WHERE qr_code_payload = $1', [qrCodePayload]);
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  },

  async create(input: {
    staffId: string;
    firstName: string;
    lastName: string;
    departmentId?: string | null;
    position?: string | null;
    phone?: string | null;
    email?: string | null;
    qrCodePayload: string;
  }): Promise<Staff> {
    const result = await pool.query(
      `INSERT INTO staff (staff_id, first_name, last_name, department_id, position, phone, email, qr_code_payload)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [
        input.staffId,
        input.firstName,
        input.lastName,
        input.departmentId ?? null,
        input.position ?? null,
        input.phone ?? null,
        input.email ?? null,
        input.qrCodePayload,
      ]
    );
    return mapRow(result.rows[0]);
  },

  async update(
    id: string,
    input: Partial<{
      firstName: string;
      lastName: string;
      departmentId: string | null;
      position: string | null;
      phone: string | null;
      email: string | null;
      active: boolean;
      photoUrl: string | null;
      qrCodeUrl: string | null;
      qrCodePayload: string | null;
    }>
  ): Promise<Staff | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let i = 1;

    const columnMap: Record<string, string> = {
      firstName: 'first_name',
      lastName: 'last_name',
      departmentId: 'department_id',
      position: 'position',
      phone: 'phone',
      email: 'email',
      active: 'active',
      photoUrl: 'photo_url',
      qrCodeUrl: 'qr_code_url',
      qrCodePayload: 'qr_code_payload',
    };

    for (const [key, column] of Object.entries(columnMap)) {
      if (Object.prototype.hasOwnProperty.call(input, key)) {
        fields.push(`${column} = $${i}`);
        values.push((input as any)[key]);
        i += 1;
      }
    }

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    const result = await pool.query(`UPDATE staff SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`, values);
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  },

  async updateLastScan(id: string, lastScanAt: Date, status: AttendanceStatus): Promise<void> {
    await pool.query('UPDATE staff SET last_scan_at = $2, last_status = $3 WHERE id = $1', [id, lastScanAt, status]);
  },

  async delete(id: string): Promise<boolean> {
    const result = await pool.query('DELETE FROM staff WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  },

  async count(): Promise<number> {
    const result = await pool.query('SELECT COUNT(*)::int AS count FROM staff WHERE active = true');
    return result.rows[0].count;
  },

  async nextStaffCode(): Promise<string> {
    // Generates PSC-0001, PSC-0002, ... based on the current max sequence.
    const result = await pool.query(
      `SELECT staff_id FROM staff WHERE staff_id LIKE 'PSC-%' ORDER BY staff_id DESC LIMIT 1`
    );
    const last = result.rows[0]?.staff_id as string | undefined;
    const lastNumber = last ? parseInt(last.replace('PSC-', ''), 10) : 0;
    const next = (lastNumber + 1).toString().padStart(4, '0');
    return `PSC-${next}`;
  },
};
