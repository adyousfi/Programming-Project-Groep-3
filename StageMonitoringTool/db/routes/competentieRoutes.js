import express from 'express';
import competentieController from '../objectControllers/competentieController.js';
import { checkId } from '../../backend/checkId.js';
import requireRole from '../../backend/auth/requireRole.js';
import { ROLES } from '../userModel/user.js';

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('competentie_id', checkId);

// B3.7 Least privilege: everybody can read, only an admin can change
const everybody = requireRole(...Object.values(ROLES));
const adminOnly = requireRole(ROLES.ADMIN);

router.get('/all', everybody, competentieController.getAllCompetenties);
router.get('/all-met-rubrieken', everybody, competentieController.getAllCompetentiesMetRubrieken);
router.post("/create-competentie", adminOnly, competentieController.createCompetentie);
router.post("/create-competentie-met-rubrieken", adminOnly, competentieController.createCompetentieMetRubrieken);
router.put('/update-competentie/:competentie_id', adminOnly, competentieController.updateCompetentie);
router.delete('/delete-competentie/:competentie_id', adminOnly, competentieController.deleteCompetentie);

export default router;

