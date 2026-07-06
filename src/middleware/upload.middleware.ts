/**
 * upload.middleware.ts
 * -----------------------------------------------------------------------
 * In-memory multer storage (files are streamed straight to Supabase
 * Storage in qrcode.service.ts, never written to local disk). Limits to
 * 5MB and JPEG/PNG only.
 */
import multer from 'multer';
import { ValidationError } from '../utils/errors';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadStaffPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new ValidationError('Only JPEG, PNG, or WEBP images are allowed'));
      return;
    }
    cb(null, true);
  },
}).single('photo');
