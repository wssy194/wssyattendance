/**
 * auditLog.repository.ts
 * -----------------------------------------------------------------------
 * Append-only writes/reads for the `audit_logs` table.
 */
import { pool } from '../config/database';
import { AuditLog } from '../types';

function mapRow(row: any): AuditLog {
  return {
    id: row.id,
    userId: row.user_id,
    userLabel: row.user_label,
    action: row.action,
    description: row.description,
    ipAddress: row.ip_address,
    metadata: row.metadata,
    createdAt: row.created_at,
  };
}

export const auditLogRepository = {
  async record(entry: {
    userId?: string | null;
    userLabel?: string | null;
    action: string;
    description?: string | null;
    ipAddress?: string | null;
    metadata?: Record<string, unknown> | null;
  }): Promise<void> {
    await pool.query(
      `INSERT INTO audit_logs (user_id, user_label, action, description, ip_address, metadata)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [
        entry.userId ?? null,
        entry.userLabel ?? null,
        entry.action,
        entry.description ?? null,
        entry.ipAddress ?? null,
        entry.metadata ? JSON.stringify(entry.metadata) : null,
      ]
    );
  },

  async list(page: number, pageSize: number): Promise<{ items: AuditLog[]; total: number }> {
    const countResult = await pool.query('SELECT COUNT(*)::int AS total FROM audit_logs');
    const offset = (page - 1) * pageSize;
    const result = await pool.query(
      'SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT $1 OFFSET $2',
      [pageSize, offset]
    );
    return { items: result.rows.map(mapRow), total: countResult.rows[0].total };
  },
};
