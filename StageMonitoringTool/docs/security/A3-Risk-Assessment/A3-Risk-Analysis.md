# A3 – Risk Assessment: Stage Monitoring Tool

Draft for group review. Scores are a proposed assessment, not measurements.

## 1. Method

- Input: the 38 threats of the final A2 STRIDE analysis (Threat IDs and Risk IDs unchanged), the source code and the team plan.
- Risk Score = Likelihood x Impact.
- **Before** = tag v1.0-before-security. **After** = origin/main, commit 58cbadd (26-12-2026). Proposed solutions are not counted.
- A score is lowered only when a code change that lowers the risk was found. This was checked by code review.
- Status: Fixed, Accepted (accepted by the group), Suggested (open or partly solved).
- **Fixed** means that the original weakness was addressed according to the code. A residual risk can remain, and runtime verification may still be needed.

| Likelihood | Meaning | Impact | Meaning |
|---|---|---|---|
| 1 Rare | Almost never | 1 Minor | Little damage |
| 2 Possible | Needs some conditions | 2 Moderate | Limited and repairable |
| 3 Likely | A normal user can do it | 3 Major | Large damage or data leak |
| 4 Almost certain | Anyone can do it, or it already applies | 4 Severe | Full control, or all data lost or exposed |

Levels: 1–3 Low, 4–6 Medium, 8–9 High, 12–16 Critical.

## 2. Most important risks

3 High or Critical risks are not resolved.

| Risk | Threat | Score after | Type | Owner | Subject |
|---|---|---|---|---|---|
| R23 | T23 | 16 Critical | Confirmed | Imad (A) | Real credentials are readable in the public repository: the Gmail login in the mail code, cloud database credentials in comments and test code, and an old .env file in the Git history |
| R02 | T02 | 8 High | Confirmed | Imad (A) | If JWT_SECRET is missing, the server signs cookies with a default key that is written in the public code |
| R37 | T37 | 8 High | Theoretical | Adam (B) | Two cases |

- **R23 (exposed credentials)** is the most urgent risk. The exposure is confirmed, but the current validity of the credentials was not verified. They must be treated as compromised, and the high priority stays until revocation or replacement is confirmed.
- **R02 (default JWT key)** matters only when JWT_SECRET is missing, but the result would be full control.
- **R37 (admin account, theoretical)** covers two different cases. *Account takeover* (an outsider gets the admin login) is reduced by MFA. *Intentional misuse* (a real administrator abuses the rights) is not prevented by MFA; it needs limited rights, a second approval for critical actions, an append-only audit log and regular reviews.

Next in line: 17 unresolved Medium risks with score 6: R01, R03, R05, R06, R07, R08, R09, R10, R11, R14, R15, R17, R20, R22, R26, R30, R32.

## 3. Before and after the security improvements

| Level | Before | After |
|---|---|---|
| Critical | 9 | 1 |
| High | 7 | 2 |
| Medium | 19 | 30 |
| Low | 3 | 5 |
| Total | 38 | 38 |

Scores reduced: 16. Unchanged: 21. Increased: 0. New risk: 1 (R31).

R31 did not exist before the login rate limiter was added. Its Before score 2 (and its place in the Low count) comes only from the minimum of the 1-4 scale and is not a real risk. The current risk is theoretical and depends on the proxy setup.

A fixed risk can still be Medium: the control lowers the likelihood, but not the damage if it fails. The fixes were not verified in a running application.

| Risk | Threat | Before | After | Status | Subject |
|---|---|---|---|---|---|
| R01 | T01 | 4x3=12 Critical | 2x3=6 Medium | Suggested | An attacker guesses passwords on the login route and logs in as another user |
| R02 | T02 | 2x4=8 High | 2x4=8 High | Suggested | If JWT_SECRET is missing, the server signs cookies with a default key that is written in the public code |
| R03 | T03 | 3x3=9 High | 2x3=6 Medium | Suggested | set-password accepts any new password, also a very weak one |
| R04 | T04 | 1x3=3 Low | 1x3=3 Low | Suggested | The "generate password" button uses Math.random(), which is not meant for secrets |
| R05 | T05 | 2x3=6 Medium | 2x3=6 Medium | Suggested | The student types the HR e-mail address of the company |
| R06 | T06 | 3x3=9 High | 2x3=6 Medium | Suggested | The student chooses the mentor e-mail address |
| R07 | T07 | 2x3=6 Medium | 2x3=6 Medium | Suggested | Anyone who has the signing link can sign |
| R08 | T08 | 2x3=6 Medium | 2x3=6 Medium | Suggested | A stolen session cookie keeps working until it expires (1 hour), also after logout or a password change |
| R09 | T09 | 3x2=6 Medium | 3x2=6 Medium | Suggested | A student can change logbook entries after the mentor has approved the week |
| R10 | T10 | 2x3=6 Medium | 2x3=6 Medium | Suggested | A student can send a new internship proposal at any time |
| R11 | T11 | 4x3=12 Critical | 2x3=6 Medium | Suggested | Scores and feedback can still be changed after submission and after the internship is finished |
| R12 | T12 | 2x2=4 Medium | 2x2=4 Medium | Suggested | A student signs an admin template again and creates a new submission, but the earlier "document validated" flag is not reset |
| R13 | T13 | 4x4=16 Critical | 1x4=4 Medium | Fixed | Without access control on the account management routes, anyone could create, change or delete accounts and change internship links, which damages the integrity of this data |
| R14 | T14 | 3x3=9 High | 2x3=6 Medium | Suggested | User input (names, company data, document names) runs as script in the signing page or in application screens (cross-site scripting) |
| R15 | T15 | 3x3=9 High | 2x3=6 Medium | Suggested | A user uploads a harmful or disguised file (for example HTML or a program with another name) |
| R16 | T16 | 1x4=4 Medium | 1x4=4 Medium | Suggested | SQL injection through request values could read or change database data |
| R17 | T17 | 2x3=6 Medium | 2x3=6 Medium | Suggested | Traffic without HTTPS can be read or changed on the network |
| R18 | T18 | 4x2=8 High | 2x2=4 Medium | Suggested | A request to /LOGIN or /login/ reaches the login route but is not written to the security log and does not count for the brute force alarm |
| R19 | T19 | 2x2=4 Medium | 2x2=4 Medium | Suggested | Important actions are not logged: internship decisions, staff links, logbook changes and approvals, scores, competency changes and document validation |
| R20 | T20 | 2x3=6 Medium | 2x3=6 Medium | Suggested | The company can deny that it signed: the stored record has only a drawn image and a time; no verified identity is kept |
| R21 | T21 | 3x2=6 Medium | 2x2=4 Medium | Suggested | The log is a normal local file without integrity protection or rotation |
| R22 | T22 | 3x2=6 Medium | 3x2=6 Medium | Suggested | When a mail cannot be sent, the app still reports success and only writes to the console |
| R23 | T23 | 4x4=16 Critical | 4x4=16 Critical | Suggested | Real credentials are readable in the public repository: the Gmail login in the mail code, cloud database credentials in comments and test code, and an old .env file in the Git history |
| R24 | T24 | 4x4=16 Critical | 1x4=4 Medium | Fixed | User lists or internship lists return password hashes or setup tokens |
| R25 | T25 | 4x3=12 Critical | 1x3=3 Low | Fixed | A logged-in user opens data of another internship by changing an id (documents, logbooks, evaluations) |
| R26 | T26 | 2x3=6 Medium | 2x3=6 Medium | Suggested | The contract download link by token works without login and without time limit, also after the contract is signed |
| R27 | T27 | 3x2=6 Medium | 1x2=2 Low | Suggested | Some error answers contain internal error text from the database layer |
| R28 | T28 | 2x2=4 Medium | 2x2=4 Medium | Suggested | The mentor screen keeps scores, feedback and student e-mail addresses in browser localStorage |
| R29 | T29 | 1x4=4 Medium | 1x4=4 Medium | Suggested | A person or malware with access to the server reads the database, uploaded contracts or log e-mail addresses; no encryption at rest or file permissions are defined in the code |
| R30 | T30 | 2x3=6 Medium | 2x3=6 Medium | Suggested | Setup links and signing links sent by e-mail can be read by anyone who gets access to a mailbox |
| R31 | T31 | did not exist (scale value 2) | 2x2=4 Medium | Suggested | Depending on the proxy configuration, all browser users may reach the server with the same IP address |
| R32 | T32 | 2x3=6 Medium | 2x3=6 Medium | Suggested | Every route accepts JSON or form bodies of 50 MB, read before the rate limiter and, for public routes, without login |
| R33 | T33 | 2x2=4 Medium | 2x2=4 Medium | Suggested | There is no storage quota, and files of deleted records stay on disk |
| R34 | T34 | 4x4=16 Critical | 1x4=4 Medium | Suggested | A database reset at startup destroys all data and creates test accounts with a known weak password |
| R35 | T35 | 3x3=9 High | 1x3=3 Low | Suggested | Known vulnerabilities in packages are used to stop or change the application |
| R36 | T36 | 4x4=16 Critical | 1x4=4 Medium | Fixed | A logged-in user uses functions of another role (for example administrator functions under /api), or a visitor skips the login check |
| R37 | T37 | 3x4=12 Critical | 2x4=8 High | Suggested | Two cases |
| R38 | T38 | 1x3=3 Low | 1x3=3 Low | Suggested | Another website makes a logged-in admin send a request that changes data without the admin wanting it (CSRF) |

## 4. Remaining risks

Fixed: 4 (R13, R24, R25, R36). Accepted: 0. Suggested: 34.

No risk is marked Accepted, because no record of a group decision was found. The team plan says that Critical and High risks must be solved, Medium risks if possible, and that Low risks may be accepted with an explanation.

| Level after | Unresolved risk IDs |
|---|---|
| Critical | R23 |
| High | R02, R37 |
| Medium | R01, R03, R05, R06, R07, R08, R09, R10, R11, R12, R14, R15, R16, R17, R18, R19, R20, R21, R22, R26, R28, R29, R30, R31, R32, R33, R34 |
| Low | R04, R27, R35, R38 |

## 5. Recommended solutions (proposed, not implemented)

1. **Now (R23, R02):** revoke and replace all exposed secrets; move mail settings to environment variables; stop the server when JWT_SECRET is missing; scan the Git history. Owner: Imad (A).
2. **Admin protection (R37):** against account takeover: MFA, setup links instead of admin-chosen passwords, alerts on unusual logins. Against intentional misuse: least privilege, a second admin for critical actions, an append-only audit log and regular reviews. Owner: Adam (B).
3. **Business rules (R05, R06, R07, R09, R10, R11, R12):** verify HR and mentor addresses, expire signing links, lock approved and finished records, archive instead of delete. Owner: Adam (B).
4. **Server and logging (R08, R18, R19, R32, R31):** revoke sessions, log every important action, close the path variant gap, lower the body size limit, test the proxy setup. Owner: Safwane (C).
5. **Other risks:** follow the Mitigation column of the register.

## 6. Limitations and assumptions

- Likelihood and impact are judgements. The group must check and agree on them.
- Assumption: the application is used with real student data and is reachable by its users over a network.
- Owners per risk are proposed from the task areas (Imad = A, Adam = B, Safwane = C). The group has not confirmed them.
- No penetration test, DAST or SAST was run for this assessment, and the full application was not started.
- Earlier checks reused from A2: an isolated logging test (R18), npm audit on the old and current lock files (R35) and a static check of route guards.
- "Before" scores for R13 and R24 also refer to tests reported in the team plan (14-12-2026). These tests were not repeated.

## 7. Information that could not be verified

- Whether any exposed password, token or key still works, or has already been replaced.
- The local .env files, including whether JWT_SECRET and SEED_DB are set.
- The production setup: server, TLS, proxy, firewall, file permissions, database rights and backups.
- Gmail account settings.
- The group members' own test results, scan outputs and screenshots (not in the repository).
- Whether the group has accepted any risk.
- Runtime behaviour of the fixes, including database cascade deletes (R10).
