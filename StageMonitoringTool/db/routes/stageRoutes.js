import express from 'express';
import stageController from '../objectControllers/stageController.js';
import adminController from '../userControllers/adminController.js';
import Stage from '../objectModel/stage.js';
import { checkId } from '../../backend/checkId.js';
import requireRole from '../../backend/auth/requireRole.js';
import { ROLES } from '../userModel/user.js';
import { ownId } from '../../backend/auth/stageAccess.js';

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('id', checkId);
router.param('docentId', checkId);
router.param('stagementorId', checkId);
router.param('studentId', checkId);

// B3.7 Least privilege: every route names the roles that need it
const adminOnly = requireRole(ROLES.ADMIN);
const studentOnly = requireRole(ROLES.STUDENT);
const mentorOnly = requireRole(ROLES.STAGEMENTOR);
const docentOnly = requireRole(ROLES.DOCENT);
const commissieOrAdmin = requireRole(ROLES.STAGECOMMISIE, ROLES.ADMIN);

router.get('/', commissieOrAdmin, stageController.selectStage);
router.post('/', studentOnly, stageController.createStage);
router.get('/goedgekeurd', adminOnly, stageController.getApprovedStages);
router.get('/docent/:docentId', docentOnly, ownId('docentId'), stageController.selectStageByDocentId);
router.get('/stagementor/:stagementorId', mentorOnly, ownId('stagementorId'), stageController.selectStageByStagementorId);
router.get('/:id', commissieOrAdmin, stageController.selectStageById);
router.get('/student/:studentId', studentOnly, ownId('studentId'), stageController.selectStageByStudentId);
// The controller decides which fields each role can change
router.put('/:id', requireRole(ROLES.STUDENT, ROLES.STAGECOMMISIE), stageController.updateStage);

router.put('/:id/docent', adminOnly, async (req, res, next) => {
  try {
    const { docent_id } = req.body;
    const stage = await Stage.findByPk(req.params.id);
    if (!stage) return res.status(404).json({ msg: 'Stage niet gevonden' });
    await stage.update({ docent_id });
    return res.json({ msg: 'Docent gekoppeld' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ msg: 'Fout bij koppelen docent' });
  }
});

router.put('/:id/stagementor', adminOnly, async (req, res, next) => {
  try {
    const { stagementor_id } = req.body;
    const stage = await Stage.findByPk(req.params.id);
    if (!stage) return res.status(404).json({ msg: 'Stage niet gevonden' });
    await stage.update({ stagementor_id });
    return res.json({ msg: 'Stagementor gekoppeld' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ msg: 'Fout bij koppelen stagementor' });
  }
});

router.put('/:id/validate-document', adminOnly, adminController.validateStudentDocument);

export default router;
