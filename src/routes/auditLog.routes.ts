import { Router } from 'express';
import { auditLogController } from '../controllers/auditLog.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';

const router = Router();

router.use(requireAuth, requireRole('administrator'));
router.get('/', auditLogController.list);

export default router;
