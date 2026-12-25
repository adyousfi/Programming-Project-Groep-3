import express from 'express';
import rubriekController from '../objectControllers/rubriekController.js';
import { checkId } from '../../backend/checkId.js';
import requireRole from '../../backend/auth/requireRole.js';
import { ROLES } from '../userModel/user.js';

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('competentie_id', checkId);
router.param('rubriek_id', checkId);

// B3.7 Least privilege: everybody can read, only an admin can change
const everybody = requireRole(...Object.values(ROLES));
const adminOnly = requireRole(ROLES.ADMIN);

router.get('/by-competentie/:competentie_id', everybody, rubriekController.getRubriekenByCompetentie);
router.post("/create-rubriek", adminOnly, rubriekController.createRubriek);
router.put('/update-rubriek/:rubriek_id', adminOnly, rubriekController.updateRubriek);

export default router;
