/**
 * qrcode.service.ts
 * -----------------------------------------------------------------------
 * Generates the PNG QR code image for a staff member (encoding the
 * attendance form URL + their opaque `qr_code_payload` token as a query
 * param) and uploads it to the `qr-codes` bucket in Supabase Storage.
 *
 * A "general" QR code (no payload) is also supported, pointing at the
 * bare attendance form URL for staff who fill in their Staff ID manually.
 */
import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import { randomBytes } from 'crypto';
import { supabaseAdmin } from '../config/database';
import { env } from '../config/env';
import { logger } from '../utils/logger';

const QR_BUCKET = 'qr-codes';
const PHOTO_BUCKET = 'staff-photos';

/** Random, non-guessable token embedded in each staff member's QR code. */
export function generateQrPayloadToken(): string {
  return randomBytes(16).toString('hex');
}

function attendanceFormUrl(qrPayload?: string): string {
  const base = `${env.frontendUrl}/attendance`;
  return qrPayload ? `${base}?staff=${encodeURIComponent(qrPayload)}` : base;
}

async function uploadPng(bucket: string, path: string, buffer: Buffer): Promise<string> {
  const { error } = await supabaseAdmin.storage.from(bucket).upload(path, buffer, {
    contentType: 'image/png',
    upsert: true,
  });
  if (error) {
    logger.error('Supabase Storage upload failed', { bucket, path, error: error.message });
    throw new Error(`Failed to upload ${bucket}/${path}: ${error.message}`);
  }
  const { data } = supabaseAdmin.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export const qrCodeService = {
  /** Generates and uploads a QR code that identifies a specific staff member. */
  async generateForStaff(staffUuid: string, qrPayload: string): Promise<string> {
    const url = attendanceFormUrl(qrPayload);
    const buffer = await QRCode.toBuffer(url, { width: 512, margin: 2 });
    return uploadPng(QR_BUCKET, `staff/${staffUuid}.png`, buffer);
  },

  /** Generates the general (non-personalized) QR code that opens the bare attendance form. */
  async generateGeneral(): Promise<string> {
    const url = attendanceFormUrl();
    const buffer = await QRCode.toBuffer(url, { width: 512, margin: 2 });
    return uploadPng(QR_BUCKET, 'general.png', buffer);
  },

  /** Uploads a staff photo (from a multipart upload buffer) and returns its public URL. */
  async uploadStaffPhoto(staffUuid: string, buffer: Buffer, mimeType: string): Promise<string> {
    const ext = mimeType === 'image/png' ? 'png' : 'jpg';
    const path = `${staffUuid}/${uuidv4()}.${ext}`;
    const { error } = await supabaseAdmin.storage.from(PHOTO_BUCKET).upload(path, buffer, {
      contentType: mimeType,
      upsert: true,
    });
    if (error) throw new Error(`Failed to upload photo: ${error.message}`);
    const { data } = supabaseAdmin.storage.from(PHOTO_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  },
};
