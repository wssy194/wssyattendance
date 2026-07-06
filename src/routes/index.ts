import { Router } from 'express';
import authRoutes from './auth.routes';
import staffRoutes from './staff.routes';
import attendanceRoutes from './attendance.routes';
import webhookRoutes from './webhook.routes';
import dashboardRoutes from './dashboard.routes';
import reportRoutes from './report.routes';
import settingsRoutes from './settings.routes';
import auditLogRoutes from './auditLog.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/staff', staffRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/webhook', webhookRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', settingsRoutes);
router.use('/audit-logs', auditLogRoutes);

router.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

export default router;
