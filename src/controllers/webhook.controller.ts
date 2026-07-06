/**
 * webhook.controller.ts
 * -----------------------------------------------------------------------
 * Receives the Tally Forms webhook, verifies its signature, normalizes
 * the payload, and delegates to attendance.service.ts for the actual
 * sign-in/sign-out business logic. Errors thrown by the service (invalid
 * staff ID, inactive staff, duplicate scan) propagate to the global error
 * handler and are returned as the corresponding HTTP status, per the
 * spec's "Reject request. Return error." rules.
 */
import { Request, Response } from 'express';
import { attendanceService } from '../services/attendance.service';
import { parseTallyPayload, verifyTallySignature } from '../services/webhook.service';
import { UnauthorizedError } from '../utils/errors';
import { TallyWebhookPayload } from '../types';

export const webhookController = {
  async receiveTallyScan(req: Request, res: Response) {
    const signatureHeader = req.header('tally-signature');
    const rawBody = (req as Request & { rawBody?: string }).rawBody ?? JSON.stringify(req.body);

    if (!verifyTallySignature(rawBody, signatureHeader)) {
      throw new UnauthorizedError('Invalid webhook signature');
    }

    const payload = req.body as TallyWebhookPayload;
    const scan = parseTallyPayload(payload);
    const result = await attendanceService.processScan(scan);

    res.status(200).json({
      message: result.action === 'sign_in' ? 'Sign-in recorded' : 'Sign-out recorded',
      action: result.action,
      attendance: result.attendance,
    });
  },
};
