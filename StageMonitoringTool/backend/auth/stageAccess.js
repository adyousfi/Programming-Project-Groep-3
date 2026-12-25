// B3.7 Access control: the right role is not enough, it must also be your own internship
import Stage from '../../db/objectModel/stage.js';
import { ROLES } from '../../db/userModel/user.js';
import { isId } from '../checkId.js';

const refuse = (res) => res.status(403).json({ msg: 'Geen toegang' });

// Only an admin and the people of this internship (student, teacher, mentor) have access
export async function canAccessStage(user, stageId) {
  if (!user) return false;
  if (user.role === ROLES.ADMIN) return true;

  const stage = await Stage.findByPk(stageId);
  if (!stage) return false;
  return [stage.student_id, stage.docent_id, stage.stagementor_id].includes(user.user_id);
}

// For a route with an internship id. getStageId tells where the id is: in the URL or in the body
export function ownStage(getStageId) {
  return async (req, res, next) => {
    const stageId = getStageId(req);
    if (!isId(stageId)) return res.status(400).json({ msg: 'Ongeldig verzoek.' });
    return (await canAccessStage(req.user, stageId)) ? next() : refuse(res);
  };
}

// For a route with a user id in the URL: you can only ask for your own data
export function ownId(param) {
  return (req, res, next) => (req.params[param] === String(req.user.user_id) ? next() : refuse(res));
}
