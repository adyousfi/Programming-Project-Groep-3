// C4 Logging and monitoring: write security events to logs/security.log
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'security.log');

fs.mkdirSync(LOG_DIR, { recursive: true });

// These fields are never written to the log
const SECRET_FIELDS = ['password', 'token', 'cookie', 'authorization', 'secret'];

function clean(details) {
  const safe = {};
  for (const [key, value] of Object.entries(details)) {
    if (SECRET_FIELDS.some((word) => key.toLowerCase().includes(word))) continue;
    // Remove line breaks, so nobody can add fake lines to the log (log injection)
    safe[key] = String(value ?? '').replace(/[\r\n]+/g, ' ').slice(0, 200);
  }
  return safe;
}

export function logSecurity(level, event, details = {}) {
  const line = `${new Date().toISOString()} [${level}] ${event} ${JSON.stringify(clean(details))}\n`;
  try {
    fs.appendFileSync(LOG_FILE, line);
  } catch (err) {
    console.error('Could not write to the security log:', err.message);
  }
}

// Monitoring: alarm when one IP address fails to log in 5 times within 5 minutes
const FAILED_LIMIT = 5;
const WINDOW_MS = 5 * 60 * 1000;
const failedLogins = new Map();

export function registerFailedLogin(ip) {
  const now = Date.now();
  const recent = (failedLogins.get(ip) || []).filter((time) => now - time < WINDOW_MS);
  recent.push(now);
  failedLogins.set(ip, recent);

  if (recent.length >= FAILED_LIMIT) {
    logSecurity('ALERT', 'POSSIBLE BRUTE FORCE', { ip, failedAttempts: recent.length });
  }
}