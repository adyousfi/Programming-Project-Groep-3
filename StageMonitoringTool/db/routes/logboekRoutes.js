import express from 'express';
import logboekController from '../objectControllers/logboekController.js';
import { checkId } from '../../backend/checkId.js';

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('logboek_id', checkId);
router.param('stageId', checkId);

router.get("/entry/:logboek_id", logboekController.getLogboekById);
router.get("/stage/:stageId", logboekController.getLogboekByStage);
router.post("/", logboekController.upsertLogboek);
router.post("/submit-week", logboekController.submitWeek);
router.post("/afvink-week-student", logboekController.afvinkWeekDoorStudent);
router.post("/create-logboek", logboekController.createLogboek);

export default router;
