import { Router } from 'express';
import { staffController } from '../controllers/staff.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { requireRole } from '../middleware/rbac.middleware';
import { validate } from '../middleware/validate.middleware';
import { uploadStaffPhoto } from '../middleware/upload.middleware';
import { createStaffSchema, listStaffQuerySchema, staffIdParamSchema, updateStaffSchema } from '../validators/staff.validator';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listStaffQuerySchema), staffController.list);
router.get('/:id', validate(staffIdParamSchema), staffController.getById);

router.post('/', requireRole('administrator', 'hr'), validate(createStaffSchema), staffController.create);
router.put('/:id', requireRole('administrator', 'hr'), validate(updateStaffSchema), staffController.update);
router.delete('/:id', requireRole('administrator'), validate(staffIdParamSchema), staffController.remove);

router.post('/:id/activate', requireRole('administrator', 'hr'), validate(staffIdParamSchema), staffController.activate);
router.post('/:id/deactivate', requireRole('administrator', 'hr'), validate(staffIdParamSchema), staffController.deactivate);

router.post('/:id/photo', requireRole('administrator', 'hr'), validate(staffIdParamSchema), uploadStaffPhoto, staffController.uploadPhoto);
router.post('/:id/qr-code/regenerate', requireRole('administrator', 'hr'), validate(staffIdParamSchema), staffController.regenerateQrCode);

export default router;
