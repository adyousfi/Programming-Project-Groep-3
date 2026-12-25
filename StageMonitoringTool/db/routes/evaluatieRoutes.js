import express from 'express';
import evaluatieController from '../objectControllers/evaluatieController.js';
import { checkId, checkStageIdQuery } from '../../backend/checkId.js';
import requireRole from '../../backend/auth/requireRole.js';
import { ROLES } from '../userModel/user.js';
import { ownStage } from '../../backend/auth/stageAccess.js';

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('stageId', checkId);
router.use(checkStageIdQuery);

// B3.7 Least privilege: only the people of this internship, and only a teacher can start an evaluation
const docentOnly = requireRole(ROLES.DOCENT);
const stagePeople = requireRole(ROLES.STUDENT, ROLES.STAGEMENTOR, ROLES.DOCENT);
const ownStageInBody = ownStage((req) => req.body?.stage_id);
const ownStageInQuery = ownStage((req) => req.query.stage_id);
const ownStageInUrl = ownStage((req) => req.params.stageId);

router.post("/create-evaluatie", docentOnly, ownStageInBody, evaluatieController.createEvaluatie);

// Frontend: check of evaluaties bestaan + toon bestaande per competentie
router.get('/status', stagePeople, ownStageInQuery, evaluatieController.getEvaluatieStatus);

// Frontend: check of door docent aangemaakte tussentijdse evaluatie bestaat
router.get('/tussentijds-status', stagePeople, ownStageInQuery, evaluatieController.getTussentijdsStatus);

// Frontend: maak evaluatie-instanties per competentie
router.post('/create-per-competentie', docentOnly, ownStageInBody, evaluatieController.createEvaluatiesPerCompetentie);

// Frontend: update score + feedback per competentie
router.put('/:stageId/per-competentie', stagePeople, ownStageInUrl, evaluatieController.updateEvaluatiesPerCompetentie);

export default router;


