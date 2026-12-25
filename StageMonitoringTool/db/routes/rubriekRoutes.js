import express from 'express';
import rubriekController from '../objectControllers/rubriekController.js';
import { checkId } from '../../backend/checkId.js';

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('competentie_id', checkId);
router.param('rubriek_id', checkId);

router.get('/by-competentie/:competentie_id', rubriekController.getRubriekenByCompetentie);
router.post("/create-rubriek", rubriekController.createRubriek);
router.put('/update-rubriek/:rubriek_id', rubriekController.updateRubriek);

export default router;
