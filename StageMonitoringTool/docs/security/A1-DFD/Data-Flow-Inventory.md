# Data Flow Inventory

Line numbers refer to the review copy of 26 December 2026. All paths are relative to `StageMonitoringTool/`.
Flows between E1-E5 and a server process pass through P1 (web frontend): `vite.config.js:12-26`. Exceptions: F19 and F46 (direct API calls, no screen) and F20 and F21 (public signing link) go straight to P5.
`mailBot/mailConnection.js` was supplied by the author on 26 December 2026, with the e-mail address and password replaced by REDACTED.
Element numbers follow the group assignment plan: E2 is the mentor, E3 is the lecturer, P1-P6 are the processes.

| ID | Sheet | From | To | Data | Status | Source reference |
|---|---|---|---|---|---|---|
| F01 | 1A | E1-E5 | P2 | Login credentials | Verified | db/routes/userRoutes.js:19; db/userControllers/userController.js:176-183; src/main.js:256 |
| F02 | 1A | P2 | E1-E5 | Login result, JWT session cookie | Verified | db/userControllers/userController.js:187-204, 212-236; backend/auth/authMiddleware.js:9-21 |
| F03 | 1A | P2 | D1 | User lookup (email or user id) | Verified | db/userControllers/userController.js:180, 219; backend/auth/requireRole.js:17 |
| F04 | 1A | D1 | P2 | User record, role, password hash | Verified | db/userControllers/userController.js:180-181; db/userModel/user.js (defaultScope/withSecrets) |
| F05 | 1A | E5 | P3 | User management data | Verified | db/routes/userRoutes.js:28-31; db/userControllers/userController.js:16-66, 83-174; src/admin/admin.js |
| F06 | 1A | P3 | E5 | User information (no secret fields) | Verified | db/routes/userRoutes.js:27; db/userControllers/userController.js:68-81, 58, 105 |
| F07 | 1A | P3 | D1 | Account and profile changes, setup token | Verified | db/userControllers/userController.js:26-54, 101, 124-147, 164 |
| F08 | 1A | D1 | P3 | User accounts | Verified | db/userControllers/userController.js:70, 88, 119, 162 |
| F09 | 1A | P3 | P6 | Email, name, role, setup token | Verified | db/userControllers/userController.js:55, 165-167 |
| F10 | 1A, 1B | P5 | P6 | Recipient, names, signing/download link | Verified | db/objectControllers/documentController.js:50, 224, 682 |
| F11 | 1A | D3 | P6 | Hardcoded SMTP settings and login | Verified | mailBot/mailConnection.js:5-13 (host, port, secure, auth) |
| F12 | 1A | P6 | E7 | Email message, SMTP login (TLS) | Verified | mailBot/mailConnection.js:6-12; mailBot/sendMail/userCreate.js:112; activeUser.js:146; contractMail.js:98, 167, 268 |
| F13 | 1A | E7 | P6 | SMTP response (accepted or error) | Verified | mailBot/mailConnection.js:5-15; mailBot/sendMail/userCreate.js:112-116; contractMail.js:98-101 |
| F14 | 1B | E1 | P4 | Internship proposal or resubmission | Verified | db/routes/stageRoutes.js:26, 33; db/objectControllers/stageController.js:23-31, 108-117; src/student/formulier.js:256; aanpassen.js:159 |
| F15 | 1B | P4 | E1 | Internship status, committee feedback | Verified | db/routes/stageRoutes.js:31; db/objectControllers/stageController.js:299-356 |
| F16 | 1B | E4 | P4 | Decision and feedback | Verified | db/routes/stageRoutes.js:33; db/objectControllers/stageController.js:118-130; src/stagecommissie/beoordelen.js:146-183 |
| F17 | 1B | P4 | E4 | Internship applications | Verified | db/routes/stageRoutes.js:25, 30; db/objectControllers/stageController.js:164-219, 247-297 |
| F18 | 1B | E1 | P5 | PDF upload, drawn signature | Verified | db/routes/documentRoutes.js:69, 98; db/objectControllers/documentController.js:61-89, 746-828 |
| F19 | 1B | P5 | E3 | Student documents (API only, no UI) | Verified (API only) | db/routes/documentRoutes.js:75, 78; db/objectControllers/documentController.js:121-156; backend/auth/stageAccess.js:9-16 |
| F20 | 1B | P5 | E6 | Signing page and contract PDF | Verified | db/routes/documentRoutes.js:81, 89; db/objectControllers/documentController.js:158-171, 238-564 |
| F21 | 1B | E6 | P5 | Signing token, drawn signature | Verified | db/routes/documentRoutes.js:92; db/objectControllers/documentController.js:570-596; backend/auth/authMiddleware.js:30-32 |
| F22 | 1B | P4 | D1 | Internship, company, mentor account data | Verified | db/objectControllers/stageController.js:40-79, 130-144, 384-387; db/routes/stageRoutes.js:40, 53; db/userControllers/adminController.js:22 |
| F23 | 1B | D1 | P4 | Internship, company and user records | Verified | db/objectControllers/stageController.js:166-173, 223-229, 409-423, 476-485 |
| F24 | 1B | P5 | D1 | Document metadata, signing token, status | Verified | db/objectControllers/documentController.js:30-36, 76-83, 211-218, 659-669, 812-821 |
| F25 | 1B | D1 | P5 | Document and internship records | Verified | db/objectControllers/documentController.js:38-43, 144, 160, 240-265, 757-766 |
| F26 | 1B | P5 | D2 | Validated and signed PDF files | Verified | db/routes/documentRoutes.js:14, 34-45; db/objectControllers/documentController.js:656, 810 |
| F27 | 1B | D2 | P5 | PDF file contents | Verified | db/objectControllers/documentController.js:149-151, 164-166, 604, 776 |
| F28 | 1C | E1 | P4 | Logbook entries, week submission | Verified | db/routes/logboekRoutes.js:23, 24, 26; db/objectControllers/logboekController.js:71-182; src/student/logboek-dag.js:451-555 |
| F29 | 1C | P4 | E3 | Student logbook (progress) | Verified | db/routes/logboekRoutes.js:21, 22; db/objectControllers/logboekController.js:5-69; src/docent/student-detail.js:134 |
| F30 | 1C | P4 | E1 | Evaluations, scores, competencies | Verified | db/routes/evaluatieRoutes.js:24, 27; db/routes/competentieRoutes.js:16-17; db/objectControllers/evaluatieController.js:41-124 |
| F31 | 1C | E3 | P4 | Evaluation setup, scores, feedback | Verified | db/routes/evaluatieRoutes.js:21, 30, 33; db/objectControllers/evaluatieController.js:132-357; src/docent/evaluatie.js:110, 414 |
| F32 | 1C | E2 | P4 | Mentor scores and feedback | Verified | db/routes/evaluatieRoutes.js:33; db/objectControllers/evaluatieController.js:210-357; src/stagementor/mijn-stagiairs.js:550 |
| F33 | 1B | P4 | E2 | Assigned students and details | Verified | db/routes/stageRoutes.js:29; db/objectControllers/stageController.js:474-528; src/stagementor/mijn-stagiairs.js:945 |
| F34 | 1C | P4 | D1 | Logbook entries, week approval | Verified | db/objectControllers/logboekController.js:97-107, 133-144, 164-171, 228-239 |
| F35 | 1C | D1 | P4 | Logbook and internship records | Verified | db/objectControllers/logboekController.js:10, 29, 45-48, 89, 195, 210 |
| F36 | 1C | P4 | D1 | Evaluations, competencies, final status | Verified | db/objectControllers/evaluatieController.js:7-13, 156-193, 260-342; db/objectControllers/competentieController.js; db/objectControllers/rubriekController.js |
| F37 | 1C | D1 | P4 | Evaluations, competencies, rubrics | Verified | db/objectControllers/evaluatieController.js:49-59, 147-150, 230-268 |
| F38 | 1A | E1-E5 | P2 | Setup token, new password | Verified | db/routes/userRoutes.js:22; db/userControllers/userController.js:245-249; src/auth/set-password.js:70 |
| F39 | 1A | P2 | D1 | New password hash, clear token | Verified | db/userControllers/userController.js:254-258 |
| F40 | 1A | D3 | P2 | JWT secret, database credentials | Verified | backend/auth/authMiddleware.js:5-7; db/dbConnection.js:3-10; backend/server.js:27-36 |
| F41 | 1A | P2 | D4 | Login, password and access events | Verified | backend/securityMiddleware.js:6-15, 34-70; backend/logger.js:25-47; backend/server.js:70-85 |
| F42 | 1A | P3 | D4 | User management events | Verified | backend/securityMiddleware.js:6-11, 62-67; backend/logger.js:25-32 |
| F43 | 1B | P5 | E1 | Document list and files | Verified | db/routes/documentRoutes.js:72, 78; db/objectControllers/documentController.js:91-119, 142-156; src/student/documenten.js |
| F44 | 1B | E5 | P5 | PDF templates and contracts | Verified | db/routes/documentRoutes.js:66, 86; db/objectControllers/documentController.js:23-59, 179-231; src/admin/adminDocumenten.js:592, 717 |
| F45 | 1B | P5 | E5 | Documents and contract status | Verified | db/routes/documentRoutes.js:75, 78, 95; db/objectControllers/documentController.js:121-156, 699-741 |
| F46 | 1B | P5 | E2 | Student documents (API only, no UI) | Verified (API only) | db/routes/documentRoutes.js:75, 78; backend/auth/stageAccess.js:15 |
| F47 | 1B | P5 | D4 | Document events | Verified | backend/securityMiddleware.js:12-14, 62-64 |
| F48 | 1B | E5 | P4 | Staff links, validation, company data | Verified | db/routes/stageRoutes.js:35-61; db/routes/userRoutes.js:34; db/routes/bedrijfRoutes.js:9-12; src/admin/koppeldocent.js:106, 470 |
| F49 | 1B | P4 | E5 | Internship and staff overview | Verified | db/routes/stageRoutes.js:25, 27, 30; db/routes/userRoutes.js:33, 35; db/routes/docentRoutes.js:9-11 |
| F50 | 1B | P4 | E3 | Assigned students, final results | Verified | db/routes/stageRoutes.js:28; db/objectControllers/stageController.js:400-472; src/docent/mijn-studenten.js:316 |
| F51 | 1C | P4 | E1 | Own logbook entries | Verified | db/routes/logboekRoutes.js:22; src/student/logboek.js:19 |
| F52 | 1C | P4 | E2 | Logbook entries | Verified | db/routes/logboekRoutes.js:22; db/objectControllers/logboekController.js:21-32; src/stagementor/mijn-stagiairs.js:583 |
| F53 | 1C | E2 | P4 | Weekly logbook approval | Verified | db/routes/logboekRoutes.js:25; db/objectControllers/logboekController.js:184-246; src/stagementor/mijn-stagiairs.js:843 |
| F54 | 1C | E1 | P4 | Self-scores and feedback | Verified | db/routes/evaluatieRoutes.js:33; db/objectControllers/evaluatieController.js:210-275; src/student/evaluatie.js:318 |
| F55 | 1C | P4 | E3 | Evaluations and competencies | Verified | db/routes/evaluatieRoutes.js:24, 27; db/routes/competentieRoutes.js:17 |
| F56 | 1C | P4 | E2 | Evaluations and competencies | Verified | db/routes/evaluatieRoutes.js:24, 27; db/routes/competentieRoutes.js:17 |
| F57 | 1C | E5 | P4 | Competencies and rubrics | Verified | db/routes/competentieRoutes.js:18-21; db/routes/rubriekRoutes.js:18-19; src/admin/competenties.js:245-370 |
| F58 | 1C | P4 | E5 | Competency and rubric lists | Verified | db/routes/competentieRoutes.js:16-17; db/routes/rubriekRoutes.js:17 |
