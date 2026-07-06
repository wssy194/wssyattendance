import { Router } from 'express';
import { webhookController } from '../controllers/webhook.controller';
import { webhookRateLimiter } from '../middleware/rateLimiter.middleware';

const router = Router();

// No requireAuth here — Tally can't send a JWT. Authenticity is instead
// verified via the HMAC signature check inside webhookController
// (see services/webhook.service.ts:verifyTallySignature), using the raw
// body captured by the express.json() verify hook in app.ts.
router.post('/tally', webhookRateLimiter, webhookController.receiveTallyScan);

export default router;
