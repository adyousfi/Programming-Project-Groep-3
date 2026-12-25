import express from 'express';
import stageController from '../objectControllers/stageController.js';
import adminController from '../userControllers/adminController.js';
import Stage from '../objectModel/stage.js';
import { checkId } from '../../backend/checkId.js';

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('id', checkId);
router.param('docentId', checkId);
router.param('stagementorId', checkId);
router.param('studentId', checkId);

router.get('/', stageController.selectStage);
router.post('/', stageController.createStage);
router.get('/goedgekeurd', stageController.getApprovedStages);
router.get('/docent/:docentId', stageController.selectStageByDocentId);
router.get('/stagementor/:stagementorId', stageController.selectStageByStagementorId);
router.get('/:id', stageController.selectStageById);
router.get('/student/:studentId', stageController.selectStageByStudentId);
router.put('/:id', stageController.updateStage);

router.put('/:id/docent', async (req, res, next) => {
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

router.put('/:id/stagementor', async (req, res, next) => {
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

router.put('/:id/validate-document', adminController.validateStudentDocument);

export default router;
