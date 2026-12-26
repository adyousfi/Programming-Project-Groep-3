import 'dotenv/config'; // load .env before JWT_SECRET is read
import jwt from 'jsonwebtoken';

const TOKEN_EXPIRY = '1h';

// A4 Secrets management: no fallback value, the server does not start without a secret
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET?.trim()) {
  throw new Error('Configuration error: JWT_SECRET is missing or empty. Set it in .env (see .env.example).');
}

export function generateToken(user) {
  return jwt.sign(
    {
      user_id: user.user_id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export default function authMiddleware(req, res, next) {
  // B3.4 Only these two links work without a login (they use their own secret token).
  // We check the start of the path, so "?x=/api/documents/sign" cannot skip the login anymore
  if (req.path.startsWith('/documents/sign/') || req.path.startsWith('/documents/download-token/')) {
    return next();
  }

  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).json({ msg: 'Niet geautoriseerd — geen token' });
  }
  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ msg: 'Niet geautoriseerd — ongeldige token' });
  }
}