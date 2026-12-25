import express from 'express';
import bedrijfController from '../objectControllers/bedrijfController.js';
import requireRole from '../../backend/auth/requireRole.js';
import { ROLES } from '../userModel/user.js';

const router = express.Router();

// B3.7 Least privilege: only an admin can change companies
router.use(requireRole(ROLES.ADMIN));

router.post("/assign-bedrijftomentor", bedrijfController.linkBedrijfToStageMentor);
router.post("/create-bedrijf", bedrijfController.createBedrijf);

export default router;
