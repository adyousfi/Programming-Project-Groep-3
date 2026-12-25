import express from 'express';
import docentController from '../userControllers/docentController.js';
import requireRole from '../../backend/auth/requireRole.js';
import { ROLES } from '../userModel/user.js';

const router = express.Router();

// B3.7 Least privilege: only an admin needs the list of teachers
router.use(requireRole(ROLES.ADMIN));

router.get('/', docentController.selectDocent);

export default router;
