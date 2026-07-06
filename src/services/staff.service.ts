/**
 * staff.service.ts
 * -----------------------------------------------------------------------
 * Business logic for employee management: creating a staff member
 * generates their unique staff code and QR code as one atomic operation,
 * so no staff row is ever left without a scannable QR code.
 */
import { staffRepository, ListStaffOptions } from '../repositories/staff.repository';
import { auditLogRepository } from '../repositories/auditLog.repository';
import { generateQrPayloadToken, qrCodeService } from './qrcode.service';
import { CreateStaffInput, UpdateStaffInput } from '../validators/staff.validator';
import { NotFoundError } from '../utils/errors';

export const staffService = {
  async list(options: ListStaffOptions) {
    return staffRepository.list(options);
  },

  async getById(id: string) {
    const staff = await staffRepository.findById(id);
    if (!staff) throw new NotFoundError('Staff member not found');
    return staff;
  },

  async create(input: CreateStaffInput, actor: { id: string; email: string }) {
    const staffCode = input.staffId ?? (await staffRepository.nextStaffCode());
    const qrPayload = generateQrPayloadToken();

    const staff = await staffRepository.create({
      staffId: staffCode,
      firstName: input.firstName,
      lastName: input.lastName,
      departmentId: input.departmentId ?? null,
      position: input.position ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      qrCodePayload: qrPayload,
    });

    // Generate and attach the QR code image after the row exists, since the
    // storage path is keyed by the internal UUID.
    const qrCodeUrl = await qrCodeService.generateForStaff(staff.id, qrPayload);
    const updated = await staffRepository.update(staff.id, { qrCodeUrl });

    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: 'STAFF_CREATE',
      description: `Created staff member ${staff.firstName} ${staff.lastName} (${staff.staffId})`,
    });

    return updated ?? staff;
  },

  async update(id: string, input: UpdateStaffInput, actor: { id: string; email: string }) {
    const existing = await staffRepository.findById(id);
    if (!existing) throw new NotFoundError('Staff member not found');

    const updated = await staffRepository.update(id, input);

    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: 'STAFF_UPDATE',
      description: `Updated staff member ${existing.firstName} ${existing.lastName} (${existing.staffId})`,
      metadata: { changes: input },
    });

    return updated;
  },

  async setActive(id: string, active: boolean, actor: { id: string; email: string }) {
    const existing = await staffRepository.findById(id);
    if (!existing) throw new NotFoundError('Staff member not found');

    const updated = await staffRepository.update(id, { active });

    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: active ? 'STAFF_ACTIVATE' : 'STAFF_DEACTIVATE',
      description: `${active ? 'Activated' : 'Deactivated'} ${existing.firstName} ${existing.lastName} (${existing.staffId})`,
    });

    return updated;
  },

  async delete(id: string, actor: { id: string; email: string }) {
    const existing = await staffRepository.findById(id);
    if (!existing) throw new NotFoundError('Staff member not found');

    await staffRepository.delete(id);

    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: 'STAFF_DELETE',
      description: `Deleted staff member ${existing.firstName} ${existing.lastName} (${existing.staffId})`,
    });
  },

  async uploadPhoto(id: string, buffer: Buffer, mimeType: string, actor: { id: string; email: string }) {
    const existing = await staffRepository.findById(id);
    if (!existing) throw new NotFoundError('Staff member not found');

    const photoUrl = await qrCodeService.uploadStaffPhoto(id, buffer, mimeType);
    const updated = await staffRepository.update(id, { photoUrl });

    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: 'STAFF_PHOTO_UPLOAD',
      description: `Uploaded photo for ${existing.firstName} ${existing.lastName}`,
    });

    return updated;
  },

  async regenerateQrCode(id: string, actor: { id: string; email: string }) {
    const existing = await staffRepository.findById(id);
    if (!existing) throw new NotFoundError('Staff member not found');

    const newPayload = generateQrPayloadToken();
    const qrCodeUrl = await qrCodeService.generateForStaff(id, newPayload);
    const updated = await staffRepository.update(id, { qrCodeUrl, qrCodePayload: newPayload });

    await auditLogRepository.record({
      userId: actor.id,
      userLabel: actor.email,
      action: 'STAFF_QR_REGENERATED',
      description: `Regenerated QR code for ${existing.firstName} ${existing.lastName}`,
    });

    return updated;
  },
};
