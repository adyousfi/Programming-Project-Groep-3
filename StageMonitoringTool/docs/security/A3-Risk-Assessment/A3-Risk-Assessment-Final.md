# A3 – Risk Assessment: Stage Monitoring Tool (Final, after A4 Secrets Management)

Draft for group review. Scores are a proposed assessment, not measurements.

This document updates the A3 assessment. The original files (`A3-Risk-Register.xlsx` and `A3-Risk-Analysis.md`) are unchanged.

## 1. Method and assessment points

- The 38 risks (R01–R38) and their threat IDs are unchanged.
- Risk Score = Likelihood x Impact.

| Name | Code version | Meaning |
|---|---|---|
| **Before** | tag v1.0-before-security | Original state. Scores unchanged |
| **After A3** | commit 58cbadd | Previous assessment |
| **Final after A4** | main, merge commit 2e6eed1 (Pull Request #65) | This assessment |

- A score is lowered only when a code change that lowers the risk was found. Proposed solutions are not counted.
- Status: Fixed, Accepted (accepted by the group), Suggested (open or partly solved).
- **Fixed** means that the original weakness was addressed according to the code. A residual risk can remain.

| Likelihood | Meaning | Impact | Meaning |
|---|---|---|---|
| 1 Rare | Almost never | 1 Minor | Little damage |
| 2 Possible | Needs some conditions | 2 Moderate | Limited and repairable |
| 3 Likely | A normal user can do it | 3 Major | Large damage or data leak |
| 4 Almost certain | Anyone can do it, or it already applies | 4 Severe | Full control, or all data lost or exposed |

Levels: 1–3 Low, 4–6 Medium, 8–9 High, 12–16 Critical.

A4 commits: 71773b0 (Gmail credentials to environment variables), d3f4190 (Azure credentials removed), 64c451b (JWT fallback removed), 7b7c680 (dedicated database variables).

## 2. Changed risks

| Risk | After A3 | Final after A4 | Change |
|---|---|---|---|
| R02 (T02) | 2x4=8 High, Suggested | 1x4=4 Medium, Fixed with residual risk | Score and status changed |
| R23 (T23) | 4x4=16 Critical, Suggested | 4x4=16 Critical, Suggested | Partially mitigated; text updated |
| R22 (T22) | 3x2=6 Medium, Suggested | 3x2=6 Medium, Suggested | Partial improvement; text updated |

No other score or status changed.

### R02 – Default JWT secret: 8 High to 4 Medium

- **Change:** the fallback secret is removed (64c451b). The server does not start when `JWT_SECRET` is missing, empty or blank.
- **Likelihood 2 to 1 (Rare):** the weakness needed a missing secret and a public fallback key. Neither path exists in the code now.
- **Impact stays 4:** a forged administrator session would still give full control.
- **Consistency:** 1x4=4 Medium matches the other fixed access risks (R13, R24, R36).
- **Residual risk:** a weak secret is still accepted; old values remain in the Git history; every other installation needs its own new secret.

### R23 – Exposed credentials: stays 16 Critical

R23 is **partially mitigated**:

- Done: Gmail and Azure credentials removed from the current main branch; mail settings read from environment variables; `.env` ignored and not tracked.
- Not done or not confirmed: revocation of the Gmail and Azure credentials is **not confirmed**. The values remain in the Git history.
- Old remote branches still contain them in their current files. At the time of this update, several branches still track a `.env` file, and several still contain the old Gmail password.
- Gitleaks (reported by the group): 0 findings in the scanned current committed files, and 1 potential secret in the Git history after 414 commits. A clean scan of current files does not remove the exposure. The single history finding does not show that only one secret was exposed.

Likelihood and impact stay 4 until revocation or replacement is confirmed. Status stays Suggested.

### R22 – Failed e-mail reported as success: stays 6 Medium

Creating or activating a user now reports a failed e-mail (71773b0). The notification mails after document validation and contract signing are still only printed to the console, and no mail status is stored or logged.

## 3. Effect of the four A4 changes on other risks

| Commit | Related risks | Conclusion |
|---|---|---|
| 71773b0 | R22, R23, R30 | R22 and R23 described above. R30 unchanged: setup and signing links are still sent by e-mail |
| d3f4190 | R23, R29 | Removes values from current files. R29 unchanged |
| 64c451b | R02, R08 | R02 reduced. R08 unchanged: a stolen token still works until it expires, also after logout |
| 7b7c680 | R29, R34 | Production now requires a database password (small improvement for R29). Seeding can now work where the old `USER` conflict blocked the database login; the `SEED_DB` condition of R34 is unchanged |

The variable conflict fixed in 7b7c680 (finding S09) was a configuration problem and has no separate risk ID. `npm audit` still reports 2 moderate findings, which R35 already includes.

## 4. Risk distribution

| Level | Before | After A3 | Final after A4 |
|---|---|---|---|
| Critical | 9 (23.7%) | 1 (2.6%) | 1 (2.6%) |
| High | 7 (18.4%) | 2 (5.3%) | 1 (2.6%) |
| Medium | 19 (50.0%) | 30 (78.9%) | 31 (81.6%) |
| Low | 3 (7.9%) | 5 (13.2%) | 5 (13.2%) |
| Total | 38 | 38 | 38 |

| | After A3 | Final after A4 |
|---|---|---|
| Fixed | 4 | 5 |
| Accepted | 0 | 0 |
| Suggested | 34 | 33 |
| Score reduced compared with Before | 16 | 17 |
| Score unchanged | 21 | 20 |
| Score increased | 0 | 0 |
| New risk (R31) | 1 | 1 |

R31 did not exist before the login rate limiter was added. Its Before score 2 is only the lowest value of the scale.

## 5. Unresolved risks after A4

| Level | Risk IDs |
|---|---|
| Critical | R23 |
| High | R37 |
| Medium | R01, R03, R05, R06, R07, R08, R09, R10, R11, R12, R14, R15, R16, R17, R18, R19, R20, R21, R22, R26, R28, R29, R30, R31, R32, R33, R34 |
| Low | R04, R27, R35, R38 |

- **R23** is the most urgent risk.
- **R37** (administrator account, theoretical) stays High: there is no MFA, and intentional misuse by an administrator is not prevented.

## 6. All risks

| Risk | Threat | Before | After A3 | Final after A4 | Final status | Subject |
|---|---|---|---|---|---|---|
| R01 | T01 | 4x3=12 Critical | 2x3=6 Medium | 2x3=6 Medium | Suggested | An attacker guesses passwords on the login route and logs in as another user |
| R02 | T02 | 2x4=8 High | 2x4=8 High | 1x4=4 Medium | Fixed | If JWT_SECRET is missing, the server signs cookies with a default key that is written in the public code |
| R03 | T03 | 3x3=9 High | 2x3=6 Medium | 2x3=6 Medium | Suggested | set-password accepts any new password, also a very weak one |
| R04 | T04 | 1x3=3 Low | 1x3=3 Low | 1x3=3 Low | Suggested | The "generate password" button uses Math.random(), which is not meant for secrets |
| R05 | T05 | 2x3=6 Medium | 2x3=6 Medium | 2x3=6 Medium | Suggested | The student types the HR e-mail address of the company |
| R06 | T06 | 3x3=9 High | 2x3=6 Medium | 2x3=6 Medium | Suggested | The student chooses the mentor e-mail address |
| R07 | T07 | 2x3=6 Medium | 2x3=6 Medium | 2x3=6 Medium | Suggested | Anyone who has the signing link can sign |
| R08 | T08 | 2x3=6 Medium | 2x3=6 Medium | 2x3=6 Medium | Suggested | A stolen session cookie keeps working until it expires (1 hour), also after logout or a password change |
| R09 | T09 | 3x2=6 Medium | 3x2=6 Medium | 3x2=6 Medium | Suggested | A student can change logbook entries after the mentor has approved the week |
| R10 | T10 | 2x3=6 Medium | 2x3=6 Medium | 2x3=6 Medium | Suggested | A student can send a new internship proposal at any time |
| R11 | T11 | 4x3=12 Critical | 2x3=6 Medium | 2x3=6 Medium | Suggested | Scores and feedback can still be changed after submission and after the internship is finished |
| R12 | T12 | 2x2=4 Medium | 2x2=4 Medium | 2x2=4 Medium | Suggested | A student signs an admin template again and creates a new submission, but the earlier "document validated" flag is not reset |
| R13 | T13 | 4x4=16 Critical | 1x4=4 Medium | 1x4=4 Medium | Fixed | Without access control on the account management routes, anyone could create, change or delete accounts and change internship links, which damages the integrity of this data |
| R14 | T14 | 3x3=9 High | 2x3=6 Medium | 2x3=6 Medium | Suggested | User input (names, company data, document names) runs as script in the signing page or in application screens (cross-site scripting) |
| R15 | T15 | 3x3=9 High | 2x3=6 Medium | 2x3=6 Medium | Suggested | A user uploads a harmful or disguised file (for example HTML or a program with another name) |
| R16 | T16 | 1x4=4 Medium | 1x4=4 Medium | 1x4=4 Medium | Suggested | SQL injection through request values could read or change database data |
| R17 | T17 | 2x3=6 Medium | 2x3=6 Medium | 2x3=6 Medium | Suggested | Traffic without HTTPS can be read or changed on the network |
| R18 | T18 | 4x2=8 High | 2x2=4 Medium | 2x2=4 Medium | Suggested | A request to /LOGIN or /login/ reaches the login route but is not written to the security log and does not count for the brute force alarm |
| R19 | T19 | 2x2=4 Medium | 2x2=4 Medium | 2x2=4 Medium | Suggested | Important actions are not logged: internship decisions, staff links, logbook changes and approvals, scores, competency changes and document validation |
| R20 | T20 | 2x3=6 Medium | 2x3=6 Medium | 2x3=6 Medium | Suggested | The company can deny that it signed: the stored record has only a drawn image and a time; no verified identity is kept |
| R21 | T21 | 3x2=6 Medium | 2x2=4 Medium | 2x2=4 Medium | Suggested | The log is a normal local file without integrity protection or rotation |
| R22 | T22 | 3x2=6 Medium | 3x2=6 Medium | 3x2=6 Medium | Suggested | When a mail cannot be sent, the app still reports success and only writes to the console |
| R23 | T23 | 4x4=16 Critical | 4x4=16 Critical | 4x4=16 Critical | Suggested | Real credentials are readable in the public repository: the Gmail login in the mail code, cloud database credentials in comments and test code, and an old .env file in the Git history |
| R24 | T24 | 4x4=16 Critical | 1x4=4 Medium | 1x4=4 Medium | Fixed | User lists or internship lists return password hashes or setup tokens |
| R25 | T25 | 4x3=12 Critical | 1x3=3 Low | 1x3=3 Low | Fixed | A logged-in user opens data of another internship by changing an id (documents, logbooks, evaluations) |
| R26 | T26 | 2x3=6 Medium | 2x3=6 Medium | 2x3=6 Medium | Suggested | The contract download link by token works without login and without time limit, also after the contract is signed |
| R27 | T27 | 3x2=6 Medium | 1x2=2 Low | 1x2=2 Low | Suggested | Some error answers contain internal error text from the database layer |
| R28 | T28 | 2x2=4 Medium | 2x2=4 Medium | 2x2=4 Medium | Suggested | The mentor screen keeps scores, feedback and student e-mail addresses in browser localStorage |
| R29 | T29 | 1x4=4 Medium | 1x4=4 Medium | 1x4=4 Medium | Suggested | A person or malware with access to the server reads the database, uploaded contracts or log e-mail addresses; no encryption at rest or file permissions are defined in the code |
| R30 | T30 | 2x3=6 Medium | 2x3=6 Medium | 2x3=6 Medium | Suggested | Setup links and signing links sent by e-mail can be read by anyone who gets access to a mailbox |
| R31 | T31 | new risk (scale value 2) | 2x2=4 Medium | 2x2=4 Medium | Suggested | Depending on the proxy configuration, all browser users may reach the server with the same IP address |
| R32 | T32 | 2x3=6 Medium | 2x3=6 Medium | 2x3=6 Medium | Suggested | Every route accepts JSON or form bodies of 50 MB, read before the rate limiter and, for public routes, without login |
| R33 | T33 | 2x2=4 Medium | 2x2=4 Medium | 2x2=4 Medium | Suggested | There is no storage quota, and files of deleted records stay on disk |
| R34 | T34 | 4x4=16 Critical | 1x4=4 Medium | 1x4=4 Medium | Suggested | A database reset at startup destroys all data and creates test accounts with a known weak password |
| R35 | T35 | 3x3=9 High | 1x3=3 Low | 1x3=3 Low | Suggested | Known vulnerabilities in packages are used to stop or change the application |
| R36 | T36 | 4x4=16 Critical | 1x4=4 Medium | 1x4=4 Medium | Fixed | A logged-in user uses functions of another role (for example administrator functions under /api), or a visitor skips the login check |
| R37 | T37 | 3x4=12 Critical | 2x4=8 High | 2x4=8 High | Suggested | Two cases |
| R38 | T38 | 1x3=3 Low | 1x3=3 Low | 1x3=3 Low | Suggested | Another website makes a logged-in admin send a request that changes data without the admin wanting it (CSRF) |

## 7. Verification

Reported by the group:

- Missing or empty JWT configuration is rejected.
- A new local JWT secret was generated.
- The local `.env` file is ignored and not tracked.
- The local MySQL connection test and the frontend build passed.
- Gitleaks results as described under R23.

Targeted tests during the preparation of A4 (isolated temporary database, dummy values, mocked e-mail), on code identical to the merged application code:

- JWT startup refusal and token checks.
- HTTP checks of role and own-internship access, rate limits, security logging, cookie settings and upload restrictions.

**Full end-to-end application testing has not been completed.** The browser interface, real e-mail delivery, contract signing, and the docent and stagementor access rules were not tested.

## 8. Recommended solutions (proposed, not implemented)

1. **Now (R23):** revoke and replace the Gmail and Azure credentials and record the evidence; delete or clean the old remote branches; review the Gitleaks history finding. Removing a value from the current code is not enough. Owner: Imad (A).
2. **R02 residual:** give every installation its own random secret; consider a minimum length check. Owner: Imad (A).
3. **Admin protection (R37):** MFA, setup links instead of admin-chosen passwords, least privilege, a second administrator for critical actions, an append-only audit log. Owner: Adam (B).
4. **Business rules (R05, R06, R07, R09, R10, R11, R12):** verify HR and mentor addresses, expire signing links, lock approved records. Owner: Adam (B).
5. **Server and logging (R08, R18, R19, R22, R31, R32):** revoke sessions, log every important action, store mail status, lower the body size limit, test the proxy setup. Owner: Safwane (C).

## 9. Limitations

- Likelihood and impact are judgements. The group must check and agree on them.
- Owners are proposed from the task areas and not confirmed by the group.
- No penetration test, DAST or SAST was run for this assessment.
- Not verified: whether exposed credentials still work or were replaced; the production setup (server, TLS, proxy, permissions, backups); settings of other team members' installations.
- No risk is marked Accepted, because no record of a group decision was found.
- The existing A3 matrix images and Word tables (Tables 4.1–4.5) show the earlier assessment and were not regenerated.
