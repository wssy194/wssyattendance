import { Router } from 'express';
import { reportController } from '../controllers/report.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/daily', reportController.daily);
router.get('/weekly', reportController.weekly);
router.get('/monthly', reportController.monthly);
router.get('/department', reportController.department);
router.get('/employee', reportController.employee);
router.get('/late', reportController.late);
router.get('/early-leave', reportController.earlyLeave);
router.get('/attendance-percentage', reportController.attendancePercentage);

export default router;
