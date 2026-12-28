// C4 Security logging: decide which requests are security events and write them to the log
import { logSecurity, registerFailedLogin } from './logger.js';
import { verifyToken } from './auth/authMiddleware.js';

// Successful requests that we always want to see in the log
const SECURITY_EVENTS = [
  { method: 'POST', pattern: /^\/create-user$/, event: 'USER_CREATED' },
  { method: 'PUT', pattern: /^\/update-user\/\d+$/, event: 'USER_UPDATED' },
  { method: 'PATCH', pattern: /^\/toggle-user-active\/\d+$/, event: 'USER_ACTIVE_CHANGED' },
  { method: 'DELETE', pattern: /^\/delete-user\/\d+$/, event: 'USER_DELETED' },
  { method: 'POST', pattern: /^\/set-password$/, event: 'PASSWORD_SET' },
  { method: 'POST', pattern: /^\/api\/documents\/(admin-upload|student-upload|send-contract)$/, event: 'DOCUMENT_UPLOADED' },
  { method: 'GET', pattern: /^\/api\/documents\/(\d+\/download|download-token\/[^/]+)$/, event: 'DOCUMENT_DOWNLOADED' },
  { method: 'POST', pattern: /^\/api\/documents\/(sign\/[^/]+|student-sign\/\d+)$/, event: 'DOCUMENT_SIGNED' },
];

// Never log tokens that are part of a URL (also when the URL has capital letters)
function safePath(url) {
  return url.split('?')[0].replace(/\/(sign|download-token)\/[^/]+/i, '/$1/[hidden]');
}

// T18 Express treats /LOGIN and /login/ the same as /login, so we compare the same way
function routePath(path) {
  return path.toLowerCase().replace(/\/+$/, '') || '/';
}

// Who did it? Read the e-mail from the login cookie, if there is a valid one
function currentUser(req) {
  try {
    return verifyToken(req.cookies?.token).email;
  } catch {
    return 'anonymous';
  }
}

export default function securityLogger(req, res, next) {

  // Login: look at the answer of the login route (never at the password)
  const path = safePath(req.originalUrl);
  const route = routePath(path);

  // Login: look at the answer of the login route (never at the password)
  if (req.method === 'POST' && route === '/login') {
  const originalJson = res.json.bind(res);
  res.json = (body) => {
            // Tell the login rate limiter if this attempt worked (C3.2)
      res.locals.loginSuccess = Boolean(body?.success);
      if (res.statusCode < 400) {
        const email = req.body?.email;
        if (body?.success) {
          logSecurity('INFO', 'LOGIN_SUCCESS', { email, ip: req.ip });
        } else {
          logSecurity('WARN', 'LOGIN_FAILED', { email, ip: req.ip });
          registerFailedLogin(req.ip);
        }
      }
      return originalJson(body);
    };
  }

  // All other events: look at the status code when the answer is sent
  res.on('finish', () => {
    const base = { user: currentUser(req), ip: req.ip, method: req.method, path };

    if (res.statusCode === 401 || res.statusCode === 403) {
      logSecurity('WARN', 'ACCESS_DENIED', { ...base, status: res.statusCode });
    } else if (res.statusCode >= 500) {
      logSecurity('ERROR', 'SERVER_ERROR', { ...base, status: res.statusCode });
    } else if (res.statusCode < 400) {
      const match = SECURITY_EVENTS.find((e) => e.method === req.method && e.pattern.test(route));
    if (match) {
    logSecurity('INFO', match.event, base);
    if (match.event === 'USER_UPDATED' && req.body?.role) {
    logSecurity('INFO', 'USER_ROLE_SAVED', { ...base, newRole: req.body.role });
        }
      }
    }
  });

  next();
}