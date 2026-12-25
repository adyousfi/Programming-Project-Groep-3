import express from 'express';
import competentieController from '../objectControllers/competentieController.js';
import { checkId } from '../../backend/checkId.js';

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('competentie_id', checkId);

router.get('/all', competentieController.getAllCompetenties);
router.get('/all-met-rubrieken', competentieController.getAllCompetentiesMetRubrieken);
router.post("/create-competentie", competentieController.createCompetentie);
router.post("/create-competentie-met-rubrieken", competentieController.createCompetentieMetRubrieken);
router.put('/update-competentie/:competentie_id', competentieController.updateCompetentie);
router.delete('/delete-competentie/:competentie_id', competentieController.deleteCompetentie);

export default router;

