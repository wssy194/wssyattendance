import { Router } from 'express';
import { attendanceController } from '../controllers/attendance.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { validate } from '../middleware/validate.middleware';
import { attendanceIdParamSchema, createManualAttendanceSchema, listAttendanceQuerySchema } from '../validators/attendance.validator';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listAttendanceQuerySchema), attendanceController.list);
router.get('/:id', validate(attendanceIdParamSchema), attendanceController.getById);
router.post('/', requireRole('administrator', 'hr'), validate(createManualAttendanceSchema), attendanceController.manualEntry);

export default router;
