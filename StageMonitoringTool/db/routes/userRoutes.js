import express from 'express';
import userController from '../userControllers/userController.js';
import stageController from '../objectControllers/stageController.js';
import docentController from '../userControllers/docentController.js';
import requireRole from '../../backend/auth/requireRole.js';
import { ROLES } from '../userModel/user.js';
import { checkId } from '../../backend/checkId.js';

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('id', checkId);

router.get('/', (req, res) => {
  res.json({ status: "API is working perfectly!" });
});

// Public routes: needed before or during the login
router.post('/login', userController.loginUser);
router.get('/me', userController.checkLogin);
router.post('/logout', userController.logoutUser);
router.post('/set-password', userController.setPassword);

// B3.1 Least privilege: only an admin can use the routes below
const adminOnly = requireRole(ROLES.ADMIN);

router.get('/select-user', adminOnly, userController.selectUser);
router.post('/create-user', adminOnly, userController.createUser);
router.put('/update-user/:id', adminOnly, userController.updateUser);
router.patch('/toggle-user-active/:id', adminOnly, userController.toggleUserActive);
router.delete('/delete-user/:id', adminOnly, userController.deleteUser);

router.get('/select-stage', adminOnly, stageController.selectStageRaw);
router.post('/update-stage', adminOnly, stageController.updateStageRaw);
router.get('/select-docent', adminOnly, docentController.selectDocentRaw);

export default router;
