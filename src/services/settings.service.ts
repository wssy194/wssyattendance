/**
 * settings.service.ts
 * -----------------------------------------------------------------------
 * Wraps settings + department repositories with audit logging. Kept as a
 * service (rather than calling repositories directly from controllers) so
 * every change is consistently audited.
 */
import { settingsRepository } from '../repositories/settings.repository';
import { departmentRepository } from '../repositories/department.repository';
import { auditLogRepository } from '../repositories/auditLog.repository';
import { qrCodeService } from './qrcode.service';
import { NotFoundError } from '../utils/errors';

export const settingsService = {
  async get() {
    return settingsRepository.get();
  },

  async update(input: Partial<{ officeStart: string; officeEnd: string; gracePeriod: number; schoolName: string; timezone: string }>, actor: { id: string; email: string }) {
    const updated = await settingsRepository.update(input);
    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: 'SETTINGS_UPDATE',
      description: `${actor.email} updated system settings`,
      metadata: { changes: input },
    });
    return updated;
  },

  async regenerateGeneralQrCode() {
    return qrCodeService.generateGeneral();
  },

  async listDepartments() {
    return departmentRepository.findAll();
  },

  async createDepartment(input: { departmentName: string; description?: string | null }, actor: { id: string; email: string }) {
    const department = await departmentRepository.create(input);
    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: 'DEPARTMENT_CREATE',
      description: `Created department ${department.departmentName}`,
    });
    return department;
  },

  async updateDepartment(id: string, input: { departmentName?: string; description?: string | null }, actor: { id: string; email: string }) {
    const existing = await departmentRepository.findById(id);
    if (!existing) throw new NotFoundError('Department not found');
    const updated = await departmentRepository.update(id, input);
    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: 'DEPARTMENT_UPDATE',
      description: `Updated department ${existing.departmentName}`,
    });
    return updated;
  },

  async deleteDepartment(id: string, actor: { id: string; email: string }) {
    const existing = await departmentRepository.findById(id);
    if (!existing) throw new NotFoundError('Department not found');
    await departmentRepository.delete(id);
    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: 'DEPARTMENT_DELETE',
      description: `Deleted department ${existing.departmentName}`,
    });
  },
};
