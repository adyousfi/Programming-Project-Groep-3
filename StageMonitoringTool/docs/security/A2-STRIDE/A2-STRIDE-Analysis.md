# A2 – STRIDE Threat Model: Stage Monitoring Tool

Draft for group review. No risk scores (these follow in A3).

Current version: origin/main, commit 58cbadd (26-12-2026). Old version: tag v1.0-before-security. All paths are relative to StageMonitoringTool/. Line numbers refer to the current version unless "v1.0" is stated.

## 1. Summary

38 threats. By category: Spoofing 8, Tampering 10, Repudiation 5, Information disclosure 8, Denial of service 5, Elevation of privilege 2.

| Status | Confirmed | Theoretical | Total |
|---|---|---|---|
| Still present | 18 | 1 | 19 |
| Partially resolved | 9 | 2 | 11 |
| Needs further investigation | 0 | 4 | 4 |
| Resolved | 4 | 0 | 4 |

## 2. Terms

| Term | Meaning |
|---|---|
| Confirmed | The weakness (or, for resolved items, the control and the former weakness) is visible in the source code. This is code review, not a penetration test. |
| Theoretical | A realistic threat for which the code alone does not show an exploitable weakness, or which depends on deployment. |
| Resolved | Code review shows a control for the described threat. It was not tested at runtime. |
| Partially resolved | A control exists but a gap remains. |
| Still present | No sufficient control was found. |
| Needs further investigation | Cannot be decided from the repository. |
| N/A | The category is not relevant for this element. |
| NF | Considered; no concrete threat found in the reviewed code. |
| SRC | (flows, Spoofing) Identity of the sender is assessed at the source entity or process. |
| L | (flows) Internal flow on the same host; it can only be attacked with server access, see T29. |

## 3. STRIDE table

| Threat ID | DFD Element | STRIDE Category | Threat Description | Existing Security Measure | Proposed Solution | Status | Code Evidence | Risk ID |
|---|---|---|---|---|---|---|---|---|
| T01 | E1-E5, P2, F01 | Spoofing | An attacker guesses passwords on the login route and logs in as another user. | Failed logins are limited to 5 per 15 minutes per IP address; bcrypt password hashes; brute force alarm after 5 failures in 5 minutes. | Keep the limit. Add a per-account limit and an account alert. | Partially resolved (Confirmed) | backend/server.js:76-90 (loginLimiter); backend/logger.js:34-48; userController.js:176-183 (loginUser). The limit is per IP only (see T18 for a logging bypass and T31 for the shared proxy IP). | R01 |
| T02 | P2, D3, F02, F40 | Spoofing | If JWT_SECRET is missing, the server signs cookies with a default key that is written in the public code. Anyone can then create a valid cookie for any user id, including an administrator. | requireRole reads role and active status from the database (this does not stop a forged user id). | Stop the server at startup when JWT_SECRET is missing or weak. Remove the fallback. Use a new random secret. | Still present (Confirmed) | backend/auth/authMiddleware.js:5-7 (getSecret), 9-25; backend/auth/requireRole.js:17-28. | R02 |
| T03 | P2, E1-E5, F38 | Spoofing | set-password accepts any new password, also a very weak one. Weak accounts are easy to take over. | Setup token is a random UUID, valid for 24 hours and cleared after use; login rate limit. | Check minimum length and reject common passwords on the server. | Still present (Confirmed) | userController.js:245-258 (setPassword), 20-23, 94-96. | R03 |
| T04 | E5, P3, F05 | Spoofing | The "generate password" button uses Math.random(), which is not meant for secrets. Generated passwords may be more predictable than expected. | Passwords are hashed with bcrypt before storage. | Use crypto.getRandomValues(), or send a setup link instead of an admin-chosen password. | Still present (Confirmed) | src/admin/admin.js:390-408. | R04 |
| T05 | E1, E6, P4, P5, F14, F20, F21, TB4 | Spoofing | The student types the HR e-mail address of the company. A student can enter an own address, receive the signing link and sign the contract as the company. The admin send dialog does not show the address. | Only an admin can send the contract; the committee screen shows the company e-mail during approval. | Let an admin verify and confirm the HR address before sending; show it in the send dialog; keep a list of verified companies. | Still present (Confirmed) | stageController.js:27, 46 (createStage); db/objectControllers/documentController.js:202-224 (sendContractToBedrijf); src/admin/adminDocumenten.js:374-385; src/stagecommissie/beoordelen.js:45. | R05 |
| T06 | E1, E2, P4, F14, F22 | Spoofing | The student chooses the mentor e-mail address. A student can name a second own address as mentor, or point the internship to an existing account. For an account that is not active, the student can change name and e-mail address, and so take it over after activation. | New mentor accounts are inactive until an admin activates them; names of active accounts can no longer be changed by a student. | An admin must verify the mentor before linking. Never let a student edit an existing account; create a separate mentor invitation. | Partially resolved (Confirmed) | stageController.js:48-69 (createStage), 135-145 (updateStage). | R06 |
| T07 | P5, E6, F20, F21, TB4 | Spoofing | Anyone who has the signing link can sign. The signer is not identified, and the link does not expire. | Random UUID v4 token; a second signature for the same internship is refused. | Add an expiry date and a one-time code sent to the verified HR address; invalidate the token after signing. | Still present (Confirmed) | db/objectControllers/documentController.js:208, 238-271 (getSigningPage), 570-591 (submitSignature). | R07 |
| T08 | P2, F02 | Spoofing | A stolen session cookie keeps working until it expires (1 hour), also after logout or a password change. | httpOnly and SameSite=Lax cookie; Secure flag in production; deactivated users are refused by requireRole. | Keep a session or token version in the database and check it on each request. | Still present (Confirmed) | userController.js:238-243 (logoutUser only clears the cookie), 245-258; backend/auth/requireRole.js:17-20. | R08 |
| T09 | E1, P4, D1, F28, F34 | Tampering | A student can change logbook entries after the mentor has approved the week. The approval stays. The student can also set the entry status directly. | Only the student of the internship can write (role and ownership check). | Lock approved weeks. Set the status on the server only. Remove the unused create-logboek route or give it the same rules. | Still present (Confirmed) | db/objectControllers/logboekController.js:96-107 (upsertLogboek), 154-171 (createLogboek), 225-239. | R09 |
| T10 | P4, D1, F14, F22 | Tampering | A student can send a new internship proposal at any time. This deletes the earlier internship and its document records, and the linked logbooks and evaluations are set to be deleted by cascade. | Route is limited to the student role; the student id comes from the login. | Refuse a new proposal while an internship is active; archive instead of delete; log the action. | Still present (Confirmed) | db/objectControllers/stageController.js:40-44 (createStage); db/routes/stageRoutes.js:26; db/allimport.js:49, 53 (onDelete CASCADE). Cascade effect not tested at runtime. | R10 |
| T11 | E1-E3, P4, D1, F31, F32, F36, F54 | Tampering | Scores and feedback can still be changed after submission and after the internship is finished. The server does not check the score range. | Each role can only write its own score and feedback fields; ownership check on the internship. | Lock submitted and finished evaluations; validate scores (for example 0-5) on the server. | Still present (Confirmed) | db/objectControllers/evaluatieController.js:210-311 (updateEvaluatiesPerCompetentie); db/objectModel/evaluatie.js. | R11 |
| T12 | E1, P5, D1, F18, F24 | Tampering | A student signs an admin template again and creates a new submission, but the earlier "document validated" flag is not reset. | Only the student of that internship can sign; a normal upload does reset the flag. | Set document_validated to false in studentSignDocument, or bind validation to one document. | Still present (Confirmed) | db/objectControllers/documentController.js:812-821 (studentSignDocument) compared with :83 (studentUploadDocument). | R12 |
| T13 | P3, P4, D1, F05, F07, F48, TB1 | Tampering | Without access control on the account management routes, anyone could create, change or delete accounts and change internship links, which damages the integrity of this data. | requireRole(ADMIN) on the account and internship-link routes in userRoutes.js. | Keep the check; add automated tests for these routes. Related: T36 covers role bypass on the other routes. | Resolved (Confirmed, not runtime tested) | db/routes/userRoutes.js:25-35; backend/auth/requireRole.js:5-34. Static route check only. | R13 |
| T14 | P1, P5, F20, F43 | Tampering | User input (names, company data, document names) runs as script in the signing page or in application screens (cross-site scripting). | escapeHtml in the signing page, mail templates and many screens; Content-Security-Policy on backend and Vite server. | Review every remaining innerHTML use; move the signing script to a file and remove unsafe-inline. | Partially resolved (Confirmed) | backend/escapeHtml.js; db/objectControllers/documentController.js:274-279; backend/server.js:43-47; vite.config.js:7. Not every innerHTML statement was reviewed and no XSS test was run. | R14 |
| T15 | P5, D2, F18, F26, F44 | Tampering | A user uploads a harmful or disguised file (for example HTML or a program with another name). | PDF only: MIME type, extension and %PDF- header; 10 MB limit; random file name chosen by the server. | Consider malware scanning; active content inside a real PDF is not checked. | Partially resolved (Confirmed) | db/routes/documentRoutes.js:18-30, 33-51. | R15 |
| T16 | P2-P5, D1, F03-F04, F07-F08, F22-F25, F34-F37, F39, TB2 | Tampering | SQL injection through request values could read or change database data. | The Sequelize ORM builds the queries and escapes values. Route ids are checked by checkId. A text search of the server code found no active raw query and no literal() call. | Validate the type of every body and query value (login passes them on without a type check). Run SAST and injection tests before calling this resolved. | Needs further investigation (Theoretical) | db/objectControllers/*.js; db/userControllers/userController.js:177-180; backend/checkId.js:3-20; sequelize.query appears only in comments (db/seedDb.js:237, 239). No SAST or injection test was run. | R16 |
| T17 | P1, TB1, F01, F02, F18 | Tampering | Traffic without HTTPS can be read or changed on the network. The repository has no production TLS or web server configuration, and links are fixed to http://localhost. | Secure cookie flag and HSTS upgrade setting in production mode. | Deploy behind HTTPS; read the public base URL from configuration. | Needs further investigation (Theoretical) | userController.js:187-194; backend/server.js:35-40; db/objectControllers/documentController.js:221; mailBot/sendMail/userCreate.js:7. | R17 |
| T18 | P2, P3, P5, D4, F41, F42, F47 | Repudiation | A request to /LOGIN or /login/ reaches the login route but is not written to the security log and does not count for the brute force alarm. Other logged routes are matched in the same strict way. | Security log and alarm exist; the rate limiter still works for these paths. | Compare paths without case and trailing slash, or log inside the route handlers; enable strict and case-sensitive routing. | Still present (Confirmed) | backend/securityMiddleware.js:6-15, 35, 62. Only an isolated logging test was run (logger files with a dummy login route): /login logged 1 line, /LOGIN and /login/ logged 0. The full application was not tested. | R18 |
| T19 | E1-E5, P3, P4, D4 | Repudiation | Important actions are not logged: internship decisions, staff links, logbook changes and approvals, scores, competency changes and document validation. A user can deny an action. | Logs exist for login, user management, document upload, download and signing, access denied and server errors. | Add an audit log with user, time, object and old/new value for these actions. | Partially resolved (Confirmed) | backend/securityMiddleware.js:6-15; db/objectControllers/stageController.js:91-152, 380-398; db/objectControllers/logboekController.js:71-246; db/objectControllers/evaluatieController.js:210-348; db/userControllers/adminController.js:14-28. | R19 |
| T20 | E6, P5, D4, F21, F47 | Repudiation | The company can deny that it signed: the stored record has only a drawn image and a time; no verified identity is kept. | Signature and date are stamped on the PDF; a DOCUMENT_SIGNED log line with IP address is written. | Verify the signer (see T07), store signer name and a file hash. | Partially resolved (Confirmed) | db/objectControllers/documentController.js:624-666 (submitSignature); backend/securityMiddleware.js:14, 55. | R20 |
| T21 | D4 | Repudiation | The log is a normal local file without integrity protection or rotation. A person with server access can change or remove entries. | Line breaks are removed and values are cut to 200 characters; secret fields are skipped. | Send logs to a separate, append-only system; set rotation and retention. | Still present (Confirmed) | backend/logger.js:7-32. | R21 |
| T22 | P6, E7, F09, F10, F13 | Repudiation | When a mail cannot be sent, the app still reports success and only writes to the console. Nobody can prove whether a setup or signing mail was sent. | Errors are caught and printed. | Return the send result to the caller, store the mail status and log failures in the security log. | Still present (Confirmed) | mailBot/sendMail/userCreate.js:112-116; contractMail.js:98-101; userController.js:55-59. | R22 |
| T23 | D3, E7, F11, F40, TB3 | Information disclosure | Real credentials are readable in the public repository: the Gmail login in the mail code, cloud database credentials in comments and test code, and an old .env file in the Git history. They must be considered compromised, even though it is not known whether they still work. | .env was removed from the current files and is ignored by Git; MySQL login now comes from environment variables. | Treat every exposed secret as compromised: revoke and replace all of them now. Then move mail settings to environment variables, delete the Azure values and add secret scanning. Removing them from the code is not enough. | Still present (Confirmed) | mailBot/mailConnection.js:5-13; db/dbConnection.js:13-17 (comment); db/testConnection/testdbAzure.js:4-6; .env in tag v1.0-before-security. Values not shown here; it was not checked whether they still work. | R23 |
| T24 | P3, P4, F06, F17, F49 | Information disclosure | User lists or internship lists return password hashes or setup tokens. | Default database scope excludes password, reset token and expiry; management routes require the right role. | Keep the default scope; return only needed fields (select-stage returns full records). | Resolved (Confirmed, not runtime tested) | db/userModel/user.js:66-73; db/routes/userRoutes.js:27, 33; userController.js:68-81. | R24 |
| T25 | P4, P5, F19, F29, F43, F46, F52 | Information disclosure | A logged-in user opens data of another internship by changing an id (documents, logbooks, evaluations). | Role checks plus ownership checks (canAccessStage, ownStage, ownId, controller checks). | Keep the checks and add automated tests per role. | Resolved (Confirmed, not runtime tested) | backend/auth/stageAccess.js:9-30; db/objectControllers/documentController.js:123, 146; db/objectControllers/logboekController.js:13-27, 51-53; db/routes/evaluatieRoutes.js:21-33. | R25 |
| T26 | P5, F20, TB4 | Information disclosure | The contract download link by token works without login and without time limit, also after the contract is signed. | The token is a random UUID and is hidden in the security log. | Expire the token and disable it after signing. | Still present (Confirmed) | db/objectControllers/documentController.js:158-171 (downloadDocumentByToken); backend/auth/authMiddleware.js:30-32; backend/securityMiddleware.js:18-20. | R26 |
| T27 | P4, F57, F58, TB1 | Information disclosure | Some error answers contain internal error text from the database layer. | A general error handler hides details; most controllers return simple messages. | Remove the debug fields. | Partially resolved (Confirmed) | db/objectControllers/competentieController.js:75, 140, 166; backend/server.js:122-142. | R27 |
| T28 | E2, P1, F32 | Information disclosure | The mentor screen keeps scores, feedback and student e-mail addresses in browser localStorage. Another person on the same computer can read them after logout. | No protection found. | Keep this data only on the server; clear local data at logout. | Still present (Confirmed) | src/stagementor/mijn-stagiairs.js:134-150. | R28 |
| T29 | D1, D2, D4 | Information disclosure | A person or malware with access to the server reads the database, uploaded contracts or log e-mail addresses; no encryption at rest or file permissions are defined in the code. | Uploads are not published as static files; downloads go through access checks. | Define server file permissions, least-privilege database user, encrypted disk and backups, retention rules. | Needs further investigation (Theoretical) | db/dbConnection.js:3-10; db/routes/documentRoutes.js:14; backend/logger.js:7-10. The server setup is not in the repository. | R29 |
| T30 | E7, P6, F12, TB3 | Information disclosure | Setup links and signing links sent by e-mail can be read by anyone who gets access to a mailbox. | TLS to Gmail (port 465); setup token expires after 24 hours. | Short lifetime and one-time use for every link; do not use a personal mailbox. | Partially resolved (Theoretical) | mailBot/mailConnection.js:6-8; userController.js:33-34; db/objectControllers/documentController.js:221-224. | R30 |
| T31 | P2, P1, F01, TB1 | Denial of service | Depending on the proxy configuration, all browser users may reach the server with the same IP address. Then five wrong logins by one person could block logins for everyone for 15 minutes, and logs would not show the real client. | Successful logins are not counted. | Test with the full application behind the proxy. Forward the client address, set trust proxy for the known proxy only, and combine IP and account limits. | Needs further investigation (Theoretical) | vite.config.js:12-26 (no forwarding of the client address configured); backend/server.js:76-90. Depends on the proxy configuration. Not tested with the full application; the production setup is not in the repository. | R31 |
| T32 | P2, P4, P5, F18, F21, TB1, TB4 | Denial of service | Every route accepts JSON or form bodies of 50 MB, read before the rate limiter and, for public routes, without login. A few large requests can use much memory and CPU. | General limit of 1000 requests per 15 minutes; 10 MB limit for file uploads. | Use a small default limit (for example 100 KB) and a larger one only for the signature route; place the limiter first. | Still present (Confirmed) | backend/server.js:56-57, 89. | R32 |
| T33 | D2, P5, F26 | Denial of service | There is no storage quota, and files of deleted records stay on disk. The disk can fill up. | 10 MB per file; general rate limit. | Add quotas and cleanup of unused files; monitor disk space. | Still present (Confirmed) | db/routes/documentRoutes.js:26-30, 45; db/objectControllers/stageController.js:40-44 (records deleted, files not). | R33 |
| T34 | D1, D3 | Denial of service | A database reset at startup destroys all data and creates test accounts with a known weak password. | Reset only when SEED_DB=true and NODE_ENV is not "production"; sync no longer alters tables. | Use random test passwords; keep SEED_DB off outside development; set NODE_ENV=production on real systems. | Partially resolved (Confirmed) | backend/server.js:28-33; db/seedDb.js:230-250; db/dbConnection.js:43. | R34 |
| T35 | P1-P6 | Denial of service | Known vulnerabilities in packages are used to stop or change the application. | Commit 0f606d4 (b-sca) updated packages and removed 8 unused ones: @dropbox/sign, @sequelize/core, @sequelize/mssql, body-parser, expres, mssql, mysql, tedious. | Follow sequelize updates; do not run npm audit fix --force (it downgrades sequelize). Record the accepted risk and run npm audit regularly. | Partially resolved (Confirmed) | package.json; package-lock.json. npm audit run on 26-12-2026 on copies: v1.0 lock file 23 (3 critical, 15 high, 5 moderate); current 2 moderate (uuid 8.3.2 used by sequelize 6.37.8). The team plan (14-12-2026) recorded 19 before and expects 2 moderate after; the higher number today is probably due to newer advisories. A text search shows sequelize calls only uuid v1 and v4, while the advisory concerns v3, v5 and v6, so it is probably not reachable (not proven). | R35 |
| T36 | P4, P5, TB1 | Elevation of privilege | A logged-in user uses functions of another role (for example administrator functions under /api), or a visitor skips the login check. | requireRole on the /api routes, with the role read from the database; the login exception now checks the start of the path. | Keep a default-deny rule and test every /api route per role. Related: T13 covers the account management routes. | Resolved (Confirmed, not runtime tested) | backend/auth/authMiddleware.js:27-45; backend/auth/requireRole.js:5-34; db/routes/*.js except userRoutes.js. Static route check: only the public token routes under /api have no role check. | R36 |
| T37 | E5, P3, D1, F05 | Elevation of privilege | A stolen or misused admin account controls everything: it can set any password, change any role and log in as that user. There is no second factor. | Admin-only routes; user changes are logged. | Add MFA for admins; use setup links instead of setting passwords; alert on role changes. | Still present (Theoretical) | userController.js:83-113 (updateUser); backend/securityMiddleware.js:62-67. | R37 |
| T38 | P2, P3, F05, TB1 | Tampering | Another website makes a logged-in admin send a request that changes data without the admin wanting it (CSRF). The main effect is unwanted change of data. | SameSite=Lax cookie; CORS allow-list. No CSRF token. | Add CSRF protection if the site shares a domain with other apps. | Partially resolved (Theoretical) | userController.js:187-194; backend/server.js:57, 93-108. No CSRF test was run. | R38 |

## 4. Comparison with v1.0-before-security

| Threat ID | Short subject | Version v1.0-before-security | Current status |
|---|---|---|---|
| T01 | An attacker guesses passwords on the login route and logs in as another user. | No limit in v1.0. | Partially resolved |
| T02 | If JWT_SECRET is missing, the server signs cookies with a default key that is written in the public code | Same fallback in v1.0 (authMiddleware.js:5-7). | Still present |
| T03 | set-password accepts any new password, also a very weak one | No password rule in v1.0. | Still present |
| T04 | The "generate password" button uses Math.random(), which is not meant for secrets | Same code in v1.0. | Still present |
| T05 | The student types the HR e-mail address of the company | Same in v1.0 (stageController.js:46). | Still present |
| T06 | The student chooses the mentor e-mail address | v1.0 also allowed changes to active accounts (stageController.js:60, 130-138). | Partially resolved |
| T07 | Anyone who has the signing link can sign | Same in v1.0. | Still present |
| T08 | A stolen session cookie keeps working until it expires (1 hour), also after logout or a password change. | Same in v1.0; requireRole did not exist. | Still present |
| T09 | A student can change logbook entries after the mentor has approved the week | Same logic in v1.0; in addition no role check. | Still present |
| T10 | A student can send a new internship proposal at any time | Same in v1.0. | Still present |
| T11 | Scores and feedback can still be changed after submission and after the internship is finished | v1.0 was worse: no role or ownership checks (any user could write any score). | Still present |
| T12 | A student signs an admin template again and creates a new submission, but the earlier "document validated" flag is not reset. | Same in v1.0. | Still present |
| T13 | Without access control on the account management routes, anyone could create, change or delete accounts and change internship links, which damages the integrity of this data. | Present: these routes needed no login at all (v1.0 userRoutes.js:17-25). | Resolved |
| T14 | User input (names, company data, document names) runs as script in the signing page or in application screens (cross-site scripting). | Present in v1.0 (no escapeHtml). | Partially resolved |
| T15 | A user uploads a harmful or disguised file (for example HTML or a program with another name). | Present in v1.0 (any file type, original name). | Partially resolved |
| T16 | SQL injection through request values could read or change database data. | ORM also used in v1.0. | Needs further investigation |
| T17 | Traffic without HTTPS can be read or changed on the network | Same in v1.0, without the Secure flag. | Needs further investigation |
| T18 | A request to /LOGIN or /login/ reaches the login route but is not written to the security log and does not count for the brute force alarm | New: logging did not exist in v1.0; the gap came with it. | Still present |
| T19 | Important actions are not logged: internship decisions, staff links, logbook changes and approvals, scores, competency changes and document validation | v1.0 had no security log at all. | Partially resolved |
| T20 | The company can deny that it signed: the stored record has only a drawn image and a time; no verified identity is kept. | No logging in v1.0. | Partially resolved |
| T21 | The log is a normal local file without integrity protection or rotation | New file; v1.0 used console output only. | Still present |
| T22 | When a mail cannot be sent, the app still reports success and only writes to the console | Same in v1.0. | Still present |
| T23 | Real credentials are readable in the public repository: the Gmail login in the mail code, cloud database credentials in comments and test code, and an old .env file in the Git history | Present in v1.0; .env was still tracked then. | Still present |
| T24 | User lists or internship lists return password hashes or setup tokens. | Present in v1.0 (GET /select-user without login). | Resolved |
| T25 | A logged-in user opens data of another internship by changing an id (documents, logbooks, evaluations). | Present in v1.0 (no role or ownership checks on these routes). | Resolved |
| T26 | The contract download link by token works without login and without time limit, also after the contract is signed. | Same in v1.0. | Still present |
| T27 | Some error answers contain internal error text from the database layer. | Present in v1.0, also in the global handler. | Partially resolved |
| T28 | The mentor screen keeps scores, feedback and student e-mail addresses in browser localStorage | Same in v1.0 (not compared line by line). | Still present |
| T29 | A person or malware with access to the server reads the database, uploaded contracts or log e-mail addresses; no encryption at rest or file permissions are defined in the code. | Same in v1.0. | Needs further investigation |
| T30 | Setup links and signing links sent by e-mail can be read by anyone who gets access to a mailbox. | v1.0 passed the password hash to the activation mail function (userController.js:166); now removed. | Partially resolved |
| T31 | Depending on the proxy configuration, all browser users may reach the server with the same IP address | New: came with the rate limiter. | Needs further investigation |
| T32 | Every route accepts JSON or form bodies of 50 MB, read before the rate limiter and, for public routes, without login | Same 50 MB limit in v1.0, without rate limit. | Still present |
| T33 | There is no storage quota, and files of deleted records stay on disk | Same in v1.0, without size limit. | Still present |
| T34 | A database reset at startup destroys all data and creates test accounts with a known weak password. | Present in v1.0 (server.js:24 reset on every start). | Partially resolved |
| T35 | Known vulnerabilities in packages are used to stop or change the application. | 23 findings in today's audit of the v1.0 lock file (the team plan recorded 19 on 14-12-2026). | Partially resolved |
| T36 | A logged-in user uses functions of another role (for example administrator functions under /api), or a visitor skips the login check. | Present: /api routes had no role checks, and the login could be skipped (v1.0 authMiddleware.js:28). | Resolved |
| T37 | A stolen or misused admin account controls everything: it can set any password, change any role and log in as that user | Same in v1.0, where no login was needed. | Still present |
| T38 | Another website makes a logged-in admin send a request that changes data without the admin wanting it (CSRF) | SameSite=Lax also in v1.0. | Partially resolved |

## 5. Coverage of DFD elements

### 5.1 External entities, processes and data stores

| Element | Name | S | T | R | I | D | E | Note |
|---|---|---|---|---|---|---|---|---|
| E1 | Student | T01, T03, T05, T06 | N/A | T09, T19 | N/A | N/A | N/A | N/A for T, I, D, E: the entity is outside the system; effects on our side are assessed at processes, stores and flows. |
| E2 | Internship mentor | T01, T03, T06 | N/A | T19 | N/A | N/A | N/A | N/A for T, I, D, E: the entity is outside the system; effects on our side are assessed at processes, stores and flows. localStorage risk: T28. |
| E3 | Lecturer | T01, T03 | N/A | T19 | N/A | N/A | N/A | N/A for T, I, D, E: the entity is outside the system; effects on our side are assessed at processes, stores and flows. |
| E4 | Internship committee | T01, T03 | N/A | T19 | N/A | N/A | N/A | N/A for T, I, D, E: the entity is outside the system; effects on our side are assessed at processes, stores and flows. |
| E5 | Administrator | T01, T03, T04, T37 | N/A | T19 | N/A | N/A | N/A | N/A for T, I, D, E: the entity is outside the system; effects on our side are assessed at processes, stores and flows. |
| E6 | Company / HR (no account) | T05, T07 | N/A | T20 | N/A | N/A | N/A | N/A for T, I, D, E: the entity is outside the system; effects on our side are assessed at processes, stores and flows. |
| E7 | Gmail (SMTP) | NF | N/A | T22 | N/A | N/A | N/A | N/A for T, I, D, E: the entity is outside the system; effects on our side are assessed at processes, stores and flows. Mailbox and transport risks: T30. Server certificate checking is not switched off. |
| P1 | Web frontend and proxy | NF | T14, T17 | NF | T28 | T31, T35 | NF | NF for S, R, E: no separate threat found; access decisions are made by the server. |
| P2 | Login and session | T01, T02, T03, T08 | T16, T17, T38 | T18 | T02 | T01, T31, T32, T35 | T02 |  |
| P3 | User management | T04 | T13, T16, T38 | T19, T18 | T24 | T35 | T36, T37 |  |
| P4 | Internships, logbooks, evaluations | T05, T06 | T09, T10, T11, T12, T13, T16 | T19 | T25, T27, T24 | T10, T32, T35 | T36, T06 |  |
| P5 | Documents | T07, T05 | T12, T14, T15, T16 | T18, T20 | T25, T26 | T32, T33, T35 | T36 |  |
| P6 | Mail bot | NF | NF | T22 | T23, T30 | T22, T35 | N/A | NF for S, T: mail HTML values are escaped; recipients come from D1. E is N/A: the module has no roles and takes no requests. |
| D1 | MySQL database | N/A | T09, T10, T11, T12, T13, T16 | N/A | T29, T16, T23 | T34, T10 | N/A | S is N/A (a store is not an actor) and E is N/A (a store runs no operations). R is N/A: the audit trail is kept in D4 (see T19). |
| D2 | Uploads folder | N/A | T15 | N/A | T29, T25, T26 | T33 | N/A | S is N/A (a store is not an actor) and E is N/A (a store runs no operations). R is N/A for this store. |
| D3 | .env and settings (incl. hard-coded SMTP) | N/A | NF | N/A | T23, T02 | T34 | N/A | S is N/A (a store is not an actor) and E is N/A (a store runs no operations). R is N/A. NF for T, D: changing these files needs server or repository access. |
| D4 | Security log | N/A | T21 | T18, T19, T20, T21 | T29 | T21 | N/A | S is N/A (a store is not an actor) and E is N/A (a store runs no operations). D: no rotation. |

### 5.2 Data flows F01–F58

| Flow | Route | Data | S | T | R | I | D | E |
|---|---|---|---|---|---|---|---|---|
| F01 | E1-E5 → P2 | Login credentials | T01 | T17 | N/A | T17 | T01, T31 | N/A |
| F02 | P2 → E1-E5 | Login result, JWT session cookie | T02, T08 | T02, T17 | N/A | T08, T17 | NF | N/A |
| F03 | P2 → D1 | User lookup (email or user id) | SRC | T16 | N/A | L | L | N/A |
| F04 | D1 → P2 | User record, role, password hash | SRC | T16 | N/A | T24 | L | N/A |
| F05 | E5 → P3 | User management data | SRC | T13, T38, T17 | N/A | T17 | T32 | N/A |
| F06 | P3 → E5 | User information (no secret fields) | SRC | T17 | N/A | T24, T17 | NF | N/A |
| F07 | P3 → D1 | Account and profile changes, setup token | SRC | T13, T16 | N/A | L | L | N/A |
| F08 | D1 → P3 | User accounts | SRC | T16 | N/A | L | L | N/A |
| F09 | P3 → P6 | Email, name, role, setup token | SRC | L | N/A | T30 | T22 | N/A |
| F10 | P5 → P6 | Recipient, names, signing/download link | SRC | L | N/A | T30, T26 | T22 | N/A |
| F11 | D3 → P6 | Hardcoded SMTP settings and login | SRC | L | N/A | T23 | L | N/A |
| F12 | P6 → E7 | Email message, SMTP login (TLS) | SRC | NF | N/A | T23, T30 | T22 | N/A |
| F13 | E7 → P6 | SMTP response (accepted or error) | SRC | NF | N/A | NF | T22 | N/A |
| F14 | E1 → P4 | Internship proposal or resubmission | T05, T06 | T10, T17 | N/A | T17 | T32 | N/A |
| F15 | P4 → E1 | Internship status, committee feedback | SRC | T17 | N/A | T17 | NF | N/A |
| F16 | E4 → P4 | Decision and feedback | SRC | T17 | N/A | T17 | T32 | N/A |
| F17 | P4 → E4 | Internship applications | SRC | T17 | N/A | T24, T17 | NF | N/A |
| F18 | E1 → P5 | PDF upload, drawn signature | SRC | T15, T12, T17 | N/A | T17 | T32, T33 | N/A |
| F19 | P5 → E3 | Student documents (API only, no UI) | SRC | T17 | N/A | T25, T17 | NF | N/A |
| F20 | P5 → E6 | Signing page and contract PDF | T05, T07 | T14, T17 | N/A | T26, T17 | NF | N/A |
| F21 | E6 → P5 | Signing token, drawn signature | T07, T05 | T07, T17 | N/A | T17 | T32 | N/A |
| F22 | P4 → D1 | Internship, company, mentor account data | T06 | T06, T10, T16 | N/A | L | L | N/A |
| F23 | D1 → P4 | Internship, company and user records | SRC | T16 | N/A | L | L | N/A |
| F24 | P5 → D1 | Document metadata, signing token, status | SRC | T12, T16 | N/A | L | L | N/A |
| F25 | D1 → P5 | Document and internship records | SRC | T16 | N/A | L | L | N/A |
| F26 | P5 → D2 | Validated and signed PDF files | SRC | T15 | N/A | L | T33 | N/A |
| F27 | D2 → P5 | PDF file contents | SRC | L | N/A | T25, T26 | L | N/A |
| F28 | E1 → P4 | Logbook entries, week submission | SRC | T09, T17 | N/A | T17 | T32 | N/A |
| F29 | P4 → E3 | Student logbook (progress) | SRC | T17 | N/A | T25, T17 | NF | N/A |
| F30 | P4 → E1 | Evaluations, scores, competencies | SRC | T17 | N/A | T17 | NF | N/A |
| F31 | E3 → P4 | Evaluation setup, scores, feedback | SRC | T11, T17 | N/A | T17 | T32 | N/A |
| F32 | E2 → P4 | Mentor scores and feedback | SRC | T11, T17 | N/A | T17, T28 | T32 | N/A |
| F33 | P4 → E2 | Assigned students and details | SRC | T17 | N/A | T17 | NF | N/A |
| F34 | P4 → D1 | Logbook entries, week approval | SRC | T09, T16 | N/A | L | L | N/A |
| F35 | D1 → P4 | Logbook and internship records | SRC | T16 | N/A | L | L | N/A |
| F36 | P4 → D1 | Evaluations, competencies, final status | SRC | T11, T16 | N/A | L | L | N/A |
| F37 | D1 → P4 | Evaluations, competencies, rubrics | SRC | T16 | N/A | L | L | N/A |
| F38 | E1-E5 → P2 | Setup token, new password | T03 | T17 | N/A | T30, T17 | T01 | N/A |
| F39 | P2 → D1 | New password hash, clear token | SRC | T16 | N/A | L | L | N/A |
| F40 | D3 → P2 | JWT secret, database credentials | T02 | L | N/A | T02, T23 | L | N/A |
| F41 | P2 → D4 | Login, password and access events | SRC | T21, T18 | N/A | T29 | T21 | N/A |
| F42 | P3 → D4 | User management events | SRC | T21, T18 | N/A | T29 | T21 | N/A |
| F43 | P5 → E1 | Document list and files | SRC | T14, T17 | N/A | T25, T17 | NF | N/A |
| F44 | E5 → P5 | PDF templates and contracts | SRC | T15, T17 | N/A | T17 | T33 | N/A |
| F45 | P5 → E5 | Documents and contract status | SRC | T17 | N/A | T25, T17 | NF | N/A |
| F46 | P5 → E2 | Student documents (API only, no UI) | SRC | T17 | N/A | T25, T17 | NF | N/A |
| F47 | P5 → D4 | Document events | SRC | T21 | N/A | T29 | T21 | N/A |
| F48 | E5 → P4 | Staff links, validation, company data | SRC | T13, T17 | N/A | T17 | T32 | N/A |
| F49 | P4 → E5 | Internship and staff overview | SRC | T17 | N/A | T17, T24 | NF | N/A |
| F50 | P4 → E3 | Assigned students, final results | SRC | T17 | N/A | T25, T17 | NF | N/A |
| F51 | P4 → E1 | Own logbook entries | SRC | T17 | N/A | T17 | NF | N/A |
| F52 | P4 → E2 | Logbook entries | SRC | T17 | N/A | T17, T25, T28 | NF | N/A |
| F53 | E2 → P4 | Weekly logbook approval | SRC | T09, T17 | N/A | T17 | T32 | N/A |
| F54 | E1 → P4 | Self-scores and feedback | SRC | T11, T17 | N/A | T17 | T32 | N/A |
| F55 | P4 → E3 | Evaluations and competencies | SRC | T17 | N/A | T17 | NF | N/A |
| F56 | P4 → E2 | Evaluations and competencies | SRC | T17 | N/A | T17 | NF | N/A |
| F57 | E5 → P4 | Competencies and rubrics | SRC | T17 | N/A | T17, T27 | T32 | N/A |
| F58 | P4 → E5 | Competency and rubric lists | SRC | T17 | N/A | T27, T17 | NF | N/A |

R and E are N/A for all data flows: a flow cannot deny an action or gain rights itself. These are assessed at the entities and processes.

### 5.3 Trust boundaries

| Boundary | Name | S | T | R | I | D | E |
|---|---|---|---|---|---|---|---|
| TB1 | Internet / server | T01, T02, T08 | T17, T13, T38 | T18, T19 | T25, T17, T27 | T32, T31 | T36 |
| TB2 | Server / database | NF | T16 | NF | T29, T23 | T34 | T16 |
| TB3 | Server / Gmail | NF | NF | T22 | T23, T30 | T22 | N/A |
| TB4 | Public signing link | T07, T05 | T07, T14 | T20 | T26 | T32 | N/A |

N/A for E at TB3 and TB4: no user roles exist across these boundaries.

## 6. Limits of this analysis

- No penetration test, DAST, SAST or runtime test of the full application was run.
- Checks that were run: an isolated logging test (T18), npm audit on copies of the old and current lock files (T35), a static check of role guards on the routes, and a comparison of flow IDs with the A1 diagrams.
- DFD check: the Level 1A, 1B and 1C drawings contain the same flow IDs as the A1 inventory (F01-F58). Flow start and end points were taken from the inventory, not re-checked on the drawings by script.
- The group members' own SCA output and screenshots are not in the repository, so T35 could only be compared with the team plan and commit 0f606d4.
- No STRIDE group session is claimed. This is a draft that the group still has to discuss.
- It was not checked whether any exposed password, token or key still works. They must still be treated as compromised.
- Local .env files, the real database, database user rights, server, firewall, TLS, proxy setup, backups and Gmail account settings are not in the repository.
- Frontend: innerHTML use was checked by searching and sampling, not line by line. CSS, mock data and test scripts were not reviewed for threats.
- Chat logs, images and other documents in docs/ were not reviewed (only a secret string search).
- Git history was not fully scanned for secrets; use a tool such as gitleaks in A4.
- Branches other than main were not reviewed for threats.
- The effect of database cascade deletes (T10) was read from the code, not tested.

## 7. Changes after review

| Item | Change |
|---|---|
| T16 | Changed from Resolved to Needs further investigation; protection described. |
| T18 | States that only an isolated logging test was run. |
| T23 | Exposed credentials must be considered compromised. |
| T31 | Changed to Needs further investigation (Theoretical); depends on proxy configuration, not tested with the full application. |
| T34 | Changed from Resolved to Partially resolved: the weak test password remains when seeding is on. |
| T35 | Compared with the team plan and commit 0f606d4; audit numbers before and after added. |
| T38 | Primary category changed from Elevation of privilege to Tampering. |
| T13 / T36 | Kept separate. T13: integrity of accounts and internship links (account management routes). T36: using other roles' functions on /api routes and skipping login. |
| DFD references | Corrected or completed for several threats; coverage tables now list every threat on the elements it cites. |
