import express from 'express';
import logboekController from '../objectControllers/logboekController.js';
import { checkId } from '../../backend/checkId.js';
import requireRole from '../../backend/auth/requireRole.js';
import { ROLES } from '../userModel/user.js';
import { ownStage } from '../../backend/auth/stageAccess.js';

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('logboek_id', checkId);
router.param('stageId', checkId);

// B3.7 Least privilege: only the student writes in the logbook, only the mentor approves a week
const studentOnly = requireRole(ROLES.STUDENT);
const mentorOnly = requireRole(ROLES.STAGEMENTOR);
const docentOnly = requireRole(ROLES.DOCENT);
const stagePeople = requireRole(ROLES.STUDENT, ROLES.STAGEMENTOR, ROLES.DOCENT);
const ownStageInBody = ownStage((req) => req.body?.stage_id);

router.get("/entry/:logboek_id", docentOnly, logboekController.getLogboekById);
router.get("/stage/:stageId", stagePeople, logboekController.getLogboekByStage);
router.post("/", studentOnly, ownStageInBody, logboekController.upsertLogboek);
router.post("/submit-week", studentOnly, ownStageInBody, logboekController.submitWeek);
router.post("/afvink-week-student", mentorOnly, ownStageInBody, logboekController.afvinkWeekDoorStudent);
router.post("/create-logboek", studentOnly, ownStageInBody, logboekController.createLogboek);

export default router;
