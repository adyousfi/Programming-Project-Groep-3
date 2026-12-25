// B3.1 Access control: only logged-in users with the right role can continue
import User from '../../db/userModel/user.js';
import { verifyToken } from './authMiddleware.js';

export default function requireRole(...allowedRoles) {
  return async (req, res, next) => {
    // Step 1: is there a valid login?
    let decoded;
    try {
      decoded = verifyToken(req.cookies?.token);
    } catch {
      return res.status(401).json({ msg: 'Niet geautoriseerd' });
    }

    try {
      // Step 2: get the user from the database, so a blocked account stops working at once
      const user = await User.findByPk(decoded.user_id);
      if (!user || !user.is_active) {
        return res.status(401).json({ msg: 'Niet geautoriseerd' });
      }

      // Step 3: does this user have the right role?
      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({ msg: 'Geen toegang' });
      }

      // B3.7 Use the role from the database, the role in the token can be old
      req.user = { ...decoded, role: user.role };
      return next();
    } catch (err) {
      return next(err);
    }
  };
}