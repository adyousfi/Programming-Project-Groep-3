import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { logSecurity } from './logger.js';
import multer from 'multer';
import dotenv from 'dotenv';
import { run } from '../db/dbConnection.js';
import '../db/allimport.js';
import seedDatabase from '../db/seedDb.js';
import authMiddleware from './auth/authMiddleware.js';
import securityLogger from './securityMiddleware.js';

import userRoutes from '../db/routes/userRoutes.js';
import stageRoutes from '../db/routes/stageRoutes.js';
import documentRoutes from '../db/routes/documentRoutes.js';
import docentRoutes from '../db/routes/docentRoutes.js';
import bedrijfRoutes from '../db/routes/bedrijfRoutes.js';
import logboekRoutes from '../db/routes/logboekRoutes.js';
import competentieRoutes from '../db/routes/competentieRoutes.js';
import rubriekRoutes from '../db/routes/rubriekRoutes.js';
import evaluatieRoutes from '../db/routes/evaluatieRoutes.js';

const app = express();

dotenv.config();
// C3.5 Secure defaults: only reset the database when we ask for it, never in production
if (process.env.SEED_DB === 'true' && process.env.NODE_ENV !== 'production') {
  await seedDatabase();
} else {
  console.log('Seeding skipped: existing data is kept.');
}
// C3.1 Security headers (helmet). We use http during development, so no upgrade to https there
const isProduction = process.env.NODE_ENV === 'production';
const httpsUpgrade = isProduction ? [] : null;

const securityHeaders = helmet({
  contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': httpsUpgrade } },
});

// The contract signing page has one inline script, so it gets its own policy (see chapter 11)
const signingPageHeaders = helmet({
  contentSecurityPolicy: {
    directives: { 'script-src': ["'self'", "'unsafe-inline'"], 'upgrade-insecure-requests': httpsUpgrade },
  },
});

app.use((req, res, next) => {
  if (req.path.startsWith('/api/documents/sign/')) {
    return signingPageHeaders(req, res, next);
  }
  return securityHeaders(req, res, next);
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cookieParser());
// C4 Security logging (before the routes, so it sees every answer)
app.use(securityLogger);

// C3.2 Rate limiting: a general limit for all routes and a strict limit for failed logins
const FIFTEEN_MINUTES = 15 * 60 * 1000;

const generalLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: Number(process.env.RATE_LIMIT_MAX) || 1000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logSecurity('WARN', 'TOO_MANY_REQUESTS', { ip: req.ip, method: req.method });
    res.status(options.statusCode).json({ msg: 'Te veel verzoeken. Probeer het later opnieuw.' });
  },
});

const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 5,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (req, res) => res.locals.loginSuccess === true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logSecurity('WARN', 'TOO_MANY_LOGIN_ATTEMPTS', { email: req.body?.email, ip: req.ip });
    res.status(options.statusCode).json({ success: false, message: 'Te veel inlogpogingen. Probeer het over 15 minuten opnieuw.' });
  },
});

app.use(generalLimiter);
app.post('/login', loginLimiter);
app.use('/api', authMiddleware);

app.use(cors({
  origin: (origin, cb) => {
    const allowed = [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5500',
      'http://localhost:3000'
    ];
    if (!origin) return cb(null, true);
    if (allowed.includes(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use('/', userRoutes);
app.use('/api/stages', stageRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/docenten', docentRoutes);
app.use('/api/bedrijven', bedrijfRoutes);
app.use('/api/logboek', logboekRoutes);
app.use('/api/competenties', competentieRoutes);
app.use('/api/rubrieken', rubriekRoutes);
app.use('/api/evaluaties', evaluatieRoutes);
console.log('✅ eval routes mounted');


// C3.4 Fail securely: the user gets a simple message, the details stay in the server log
app.use((err, req, res, next) => {
  // Known upload errors: these messages are safe to show
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ msg: err.message });
  }
  if (err.message && err.message.includes('Bestandstype')) {
    return res.status(400).json({ msg: err.message });
  }

  // Origin is not on the CORS list
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ msg: 'Toegang geweigerd.' });
  }

  // All other errors: details only in the server log, never to the user
  console.error('Server error:', err);
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  const msg = status === 500 ? 'Er ging iets mis. Probeer het later opnieuw.' : 'Ongeldig verzoek.';
  return res.status(status).json({ msg });
});

async function start() {
  await run();
  app.listen(3000, () => {
    console.log('Server running on 3000');
  });
}

start();
