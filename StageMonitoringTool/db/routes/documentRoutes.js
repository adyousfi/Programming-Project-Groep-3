import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';
import documentController from '../objectControllers/documentController.js';
import { checkId } from '../../backend/checkId.js';
import requireRole from '../../backend/auth/requireRole.js';
import { ROLES } from '../userModel/user.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// B3.3 Input validation, check 1: the name and the type must be PDF
const pdfOnly = (req, file, cb) => {
  const isPdf = file.mimetype === 'application/pdf'
    && path.extname(file.originalname).toLowerCase() === '.pdf';
  if (isPdf) return cb(null, true);
  return cb(new Error('Bestandstype niet toegestaan. Alleen PDF is toegestaan.'));
};

// The file stays in memory until it is checked (max. 10 MB), so a fake file is never saved
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: pdfOnly,
  limits: { fileSize: 10 * 1024 * 1024 },
});

// B3.3 Input validation, check 2: look inside the file, because a name is easy to fake.
// Every real PDF starts with "%PDF-". Only then we save it.
const savePdf = async (req, res, next) => {
  if (!req.file) return next();

  if (req.file.buffer.subarray(0, 5).toString() !== '%PDF-') {
    return res.status(400).json({ msg: 'Bestandstype niet toegestaan. Dit is geen echte PDF.' });
  }

  try {
    // The app chooses the file name, never the user
    const safeName = `${randomUUID()}.pdf`;
    await fs.promises.writeFile(path.join(uploadsDir, safeName), req.file.buffer);
    req.file.filename = safeName;
    return next();
  } catch (err) {
    return next(err);
  }
};

const router = express.Router();

// B3.8 Every id in the URL must be a number
router.param('id', checkId);
router.param('stageId', checkId);

// B3.7 Least privilege: the role is checked before the file is read
const adminOnly = requireRole(ROLES.ADMIN);
const studentOnly = requireRole(ROLES.STUDENT);
const stagePeople = requireRole(ROLES.ADMIN, ROLES.STUDENT, ROLES.STAGEMENTOR, ROLES.DOCENT);

// ── Existing routes ──────────────────────────────────────────────────────────

// ✅ Admin upload document (student flow)
router.post('/admin-upload', adminOnly, upload.single('document'), savePdf, documentController.adminUploadDocument);

// ✅ Student upload document
router.post('/student-upload', studentOnly, upload.single('document'), savePdf, documentController.studentUploadDocument);

// ✅ GET documenten voor ingelogde student
router.get('/mijn', studentOnly, documentController.getMyDocuments);

// ✅ GET documenten voor een stage (admin)
router.get('/stage/:stageId', stagePeople, documentController.getStageDocuments);

// ✅ Download document
router.get('/:id/download', stagePeople, documentController.downloadDocument);

// ✅ Download document by token (no auth needed)
router.get('/download-token/:token', documentController.downloadDocumentByToken);

// ── Bedrijf contract signing routes ─────────────────────────────────────────

// ✅ Admin sends contract PDF to bedrijf HR for signing
router.post('/send-contract', adminOnly, upload.single('document'), savePdf, documentController.sendContractToBedrijf);

// ✅ Bedrijf HR opens the signing page (no auth — token-based)
router.get('/sign/:token', documentController.getSigningPage);

// ✅ Bedrijf HR submits signature
router.post('/sign/:token', documentController.submitSignature);

// ✅ Admin dashboard polls contract status for a stage
router.get('/contract-status/:stageId', adminOnly, documentController.getContractStatus);

// ✅ Student in-app signature
router.post('/student-sign/:id', studentOnly, documentController.studentSignDocument);

export default router;