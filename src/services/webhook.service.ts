/**
 * webhook.service.ts
 * -----------------------------------------------------------------------
 * Everything specific to Tally's webhook format lives here, isolated from
 * attendance.service.ts (which only knows about the normalized
 * `ParsedScanPayload`). If the form provider ever changes, only this file
 * needs to change.
 *
 * Tally auto-generates a random `key` per field and does not guarantee it
 * stays stable across form edits, so fields are matched by their `label`
 * (which the school controls when building the form) rather than by key.
 * Labels are matched case-insensitively and with light normalization to
 * tolerate minor edits like trailing punctuation or extra whitespace.
 */
import crypto from 'crypto';
import { env } from '../config/env';
import { ParsedScanPayload, TallyWebhookPayload } from '../types';
import { ValidationError } from '../utils/errors';

const FIELD_LABELS = {
  qrPayload: ['staff id', 'staff qr code', 'qr code', 'employee id'],
  signature: ['signature'],
  latitude: ['latitude'],
  longitude: ['longitude'],
};

function normalizeLabel(label: string): string {
  return label.trim().toLowerCase().replace(/[^a-z0-9\s]/g, '');
}

function findFieldValue(fields: TallyWebhookPayload['data']['fields'], candidates: string[]): unknown {
  const normalizedCandidates = candidates.map(normalizeLabel);
  const field = fields.find((f) => normalizedCandidates.includes(normalizeLabel(f.label)));
  return field?.value;
}

/**
 * Verifies the `tally-signature` header (HMAC-SHA256 of the raw request
 * body, signed with TALLY_WEBHOOK_SECRET) so we only trust payloads that
 * actually came from Tally.
 */
export function verifyTallySignature(rawBody: string, signatureHeader: string | undefined): boolean {
  if (!signatureHeader) return false;
  const expected = crypto.createHmac('sha256', env.tallyWebhookSecret).update(rawBody).digest('base64');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
  } catch {
    return false; // length mismatch etc. -> not equal
  }
}

export function parseTallyPayload(payload: TallyWebhookPayload): ParsedScanPayload {
  const fields = payload.data.fields;

  const qrCodePayload = findFieldValue(fields, FIELD_LABELS.qrPayload);
  if (!qrCodePayload || typeof qrCodePayload !== 'string') {
    throw new ValidationError('Tally payload is missing the Staff ID / QR code field');
  }

  const signatureRaw = findFieldValue(fields, FIELD_LABELS.signature);
  const latitudeRaw = findFieldValue(fields, FIELD_LABELS.latitude);
  const longitudeRaw = findFieldValue(fields, FIELD_LABELS.longitude);

  return {
    qrCodePayload,
    signature: typeof signatureRaw === 'string' ? signatureRaw : null,
    latitude: latitudeRaw !== undefined && latitudeRaw !== null ? Number(latitudeRaw) : null,
    longitude: longitudeRaw !== undefined && longitudeRaw !== null ? Number(longitudeRaw) : null,
    timestamp: new Date(payload.createdAt ?? Date.now()),
  };
}
