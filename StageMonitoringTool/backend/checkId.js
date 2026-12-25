// B3.8 Input validation: an id in the URL must be a whole number (1, 2, 3, ...).
// Text like "abc" or "1abc" stops here and never reaches the database.
export function isId(value) {
  return ['string', 'number'].includes(typeof value) && /^[1-9][0-9]{0,9}$/.test(value);
}

function refuse(res) {
  return res.status(400).json({ msg: 'Ongeldig verzoek.' });
}

// For an id in the path, like /stages/5. Use it with router.param()
export function checkId(req, res, next, value) {
  return isId(value) ? next() : refuse(res);
}

// For an id after the question mark, like /status?stage_id=5
export function checkStageIdQuery(req, res, next) {
  const { stage_id } = req.query;
  return stage_id === undefined || isId(stage_id) ? next() : refuse(res);
}
