# A1 - Data Flow Diagrams (Stage Monitoring Tool)

## Purpose
These diagrams show how data moves through the Stage Monitoring Tool: who sends it, which process handles it, where it is stored and where it crosses a trust boundary. They are the input for the threat model and the risk register.

## Status
- All diagrams (Level 0, Level 1 overview, 1A, 1B, 1C) are verified against the source code (26 December 2026).
- Sources: the project review copy, plus `mailBot/mailConnection.js`, supplied separately by the author with the e-mail address and password replaced by REDACTED.
- Verification means reading the code. The application was not run and no e-mail was sent.

## Files
| File | Content |
|---|---|
| DFD Level 0 – Context Diagram-2 (.drawio, .png, .svg) | Context diagram |
| DFD Level 1 - Internal Data Flows (.drawio, .svg) and -2.png | Complete Level 1 overview (large format) |
| DFD Level 1A, 1B, 1C (.drawio, .png, .svg) | Readable detail diagrams for the report |
| Data-Flow-Inventory.md | All flows with source references |
| Trust-Boundary-Inventory.md | Trust boundaries, existing measures, gaps |
| Report-Chapter-2-DFD.docx | Report chapter 2 |

## External entities
| ID | Entity | Evidence |
|---|---|---|
| E1 | Student | db/userModel/user.js (ROLES) |
| E2 | Internship Mentor (stagementor) | db/userModel/user.js |
| E3 | Lecturer (docent) | db/userModel/user.js |
| E4 | Internship Committee | db/userModel/user.js |
| E5 | Administrator | db/userModel/user.js |
| E6 | Company / HR, no account | documentController.js:179-231, documentRoutes.js:89-92 |
| E7 | Gmail mail server (smtp.gmail.com, port 465, TLS) | mailBot/mailConnection.js:5-13 |

## Processes
| ID | Process | Main code |
|---|---|---|
| P1 | Web frontend (browser SPA, served and proxied by Vite in development) | index.html, src/, vite.config.js:12-26 |
| P2 | Login and session (authentication and authorisation) | userController.js, backend/auth/ |
| P3 | User management | userRoutes.js, userController.js |
| P4 | Internships, logbook and evaluations (incl. company data, staff links, competencies, rubrics) | stageRoutes.js, logboekRoutes.js, evaluatieRoutes.js, competentieRoutes.js, rubriekRoutes.js, bedrijfRoutes.js |
| P5 | Documents and contract signing | documentRoutes.js, documentController.js |
| P6 | Mail bot | mailBot/mailConnection.js, mailBot/sendMail/ |

In the Level 0 diagram the whole system is the single process P0. In 1B and 1C, P4 is shown in parts (internships, logbook, evaluations). These parts are one process.

## Data stores
| ID | Store | Evidence |
|---|---|---|
| D1 | MySQL database | db/dbConnection.js:7-10, db/objectModel/, db/userModel/ |
| D2 | `uploads/` folder on the server disk (PDF files; metadata is in D1) | documentRoutes.js:14-50 |
| D3 | `.env` and settings. From `.env`: DB, USER, PASSWORD, JWT_SECRET, NODE_ENV, SEED_DB, RATE_LIMIT_MAX. D3 also stands for the SMTP settings and login, which are **not** in `.env` today but hard-coded in `mailBot/mailConnection.js` (F11) | dbConnection.js:3-10, authMiddleware.js:6, server.js:27-36, mailBot/mailConnection.js:5-13 |
| D4 | `logs/security.log` (not in the team plan, added because the code writes it) | backend/logger.js:7-32 |

## Data flows
There are 58 flows (F01-F58). Each one is listed with source references in `Data-Flow-Inventory.md`. All are verified in code (F19 and F46 for the API only).

## Trust boundaries
| ID | Boundary |
|---|---|
| TB1 | Internet / server (browser to application server) |
| TB2 | Server / database |
| TB3 | Server / Gmail |
| TB4 | Public signing link, token only |

Details are in `Trust-Boundary-Inventory.md`.

## Legend and notation
Rectangle (blue): external entity. Circle or ellipse (green): process. Rectangle (orange) with a D number: data store. Grey arrow: data flow. Red dashed line: trust boundary. Repeated shapes with the same ID are the same element. A short line through P1 carries the same data as the labelled flow next to it. F19 and F46 (API only) and F20 and F21 (E6) do not pass through P1.

## Level 0 / Level 1 balance
| Level 0 entity | Into the system (Level 1) | Out of the system (Level 1) |
|---|---|---|
| E1 | F01, F38, F14, F18, F28, F54 | F02, F15, F43, F51, F30 |
| E2 | F01, F38, F32, F53 | F02, F33, F52, F46, F56 |
| E3 | F01, F38, F31 | F02, F50, F29, F19, F55 |
| E4 | F01, F38, F16 | F02, F17 |
| E5 | F01, F38, F05, F48, F44, F57 | F02, F06, F49, F45, F58 |
| E6 | F21 | F20 |
| E7 | F13 | F12 |

Flows between processes and data stores, or between two processes, are internal and do not appear in Level 0.

## Security observations (input for later work, nothing was changed)
### Existing measures found in the code
- bcrypt password hashes; secret fields excluded by default from user queries.
- JWT session cookie (httpOnly, SameSite=Lax, 1 h); role and ownership checks on API routes.
- Rate limiting, Helmet headers, CORS allow-list, id validation, PDF type and header check, random file names, output escaping.
- TLS for the SMTP connection (port 465, `secure: true`).
- Security logging with a brute-force alert. Database seeding only with SEED_DB=true outside production.

### Gaps (proposed improvements, NOT implemented)
1. The Gmail address and password are hard-coded in mailBot/mailConnection.js. Create a new app password, delete the old one and move both values to `.env` (planned in A4).
2. A database password is still present in comments/test code: db/dbConnection.js:12-29 and db/testConnection/testdbAzure.js. Replace the password and remove it.
3. The JWT secret has a hard-coded fallback (authMiddleware.js:6). Stop the application when JWT_SECRET is missing.
4. Signing tokens do not expire and the download link stays valid after signing. Add expiry and invalidate after use.
5. Some competency error responses return internal error details (competentieController.js).
6. Deleting old internships removes document records but not the files in D2 (stageController.js:40-44).
7. Mail send errors are only written to the console, not to the security log. Recipient addresses are also written to the console.

## Assumptions and limitations
- The diagrams show the current hard-coded SMTP configuration, not the environment-variable version planned for A4.
- The reviewed code already contains several security fixes (role checks, rate limiting, security headers, logging). The diagrams show that state, not the code before the fixes.
- mailBot/sendMail/testEmail.js is a manual test script and is not modelled.
- The `.env` file was not supplied (correct); only the code that reads it was checked.
- Delivery of email from Gmail to users and HR is outside the system, so it is not drawn. The HR signing link travels this way.
- F19 and F46: the API allows lecturers and mentors to read documents of their own internships, but no screen calls it. These flows (F19, F46) are therefore drawn directly between P5 and E3/E2, across TB1, without P1.
- Some mentor page state is also kept in browser localStorage (src/stagementor/mijn-stagiairs.js:130-150); it is not modelled as a data store.
- Links in emails point to localhost (development setup). No production deployment is modelled.
- The team plan also reports passwords in the public GitHub repository (K3). The repository history was not checked here.
- The .drawio files were checked as valid XML, not opened in draw.io.
- The Level 1 overview is a large sheet. Use 1A, 1B and 1C in the report.
