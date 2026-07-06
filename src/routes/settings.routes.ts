import { Router } from 'express';
import { settingsController } from '../controllers/settings.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { validate } from '../middleware/validate.middleware';
import { createDepartmentSchema, updateDepartmentSchema, updateSettingsSchema } from '../validators/settings.validator';

const router = Router();

router.use(requireAuth);

router.get('/', settingsController.get);
router.put('/', requireRole('administrator'), validate(updateSettingsSchema), settingsController.update);

router.get('/departments', settingsController.listDepartments);
router.post('/departments', requireRole('administrator', 'hr'), validate(createDepartmentSchema), settingsController.createDepartment);
router.put('/departments/:id', requireRole('administrator', 'hr'), validate(updateDepartmentSchema), settingsController.updateDepartment);
router.delete('/departments/:id', requireRole('administrator'), settingsController.deleteDepartment);

export default router;
