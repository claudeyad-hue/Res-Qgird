# ResQGrid authentication audit

**Audit date:** 2026-12-03. No login credentials were available; no account was created and no authentication write request was sent.

## Findings

Backend authentication is implemented with bcryptjs password hashing (12 rounds), PostgreSQL user records, and signed JWTs. Registration is public at the API level and always assigns `viewer`. Login returns a token; protected requests use `Authorization: Bearer ...`. JWT lifetime defaults to seven days. Account status is checked during login and protected requests.

The front-end authentication experience is incomplete/disconnected. `src/pages/Login.jsx` exists and calls the backend login service, but `src/App.jsx` maps `/login` directly to a dashboard redirect. No registration form or protected route wrapper exists. The dashboard and other route elements render without a logged-in user. The backend may still reject protected writes, but frontend routes do not provide access control.

## Feature-by-feature

| Feature | Implementation evidence | Status |
| --- | --- | --- |
| Registration | `POST /api/auth/register`; validates name/email and password length 10–200; hashes with bcrypt; forces `viewer` role | Server code exists; no frontend route/form; not production-tested |
| Login | `POST /api/auth/login`; verifies bcrypt hash; rejects inactive account | Server code and unused `Login.jsx`; credentials unavailable; not tested |
| Password storage | `bcrypt.hash(password, 12)`; DB stores `password_hash`; response maps public user fields | Implemented in source; live DB record state unknown |
| Token | JWT signed with server `JWT_SECRET`; default expiry `7d`; API client sends Bearer token | Implemented in source; live issuance not tested |
| Browser session | Token in `sessionStorage` key `resquard_auth_token`; startup restores via `/auth/me`; logout removes token | Implemented in source; does not persist across browser sessions |
| Protected API | `protect` verifies token, user existence and active state; `authorize` checks role | Implemented; not tested with valid token |
| Frontend route protection | No protected-route wrapper; `/login` redirects to dashboard | Missing; UI is reachable without authentication |
| Role-based access | Roles include admin, operator, responder, medical, hospital_admin, viewer; write routes check roles in production | Server middleware present; frontend UI role gating is not a security boundary |
| Logout | Context sign-out clears session token and operational state | Implemented in source; UI flow not verified |
| Password reset | No reset routes/service/UI or provider integration found | Not implemented |
| Email verification / Gmail | No Nodemailer, SMTP, Gmail, OTP, verification-link or verified-email flow found | Not implemented |

The admin hospital-assignment endpoint allows an admin to update facility assignments and may change a non-admin account between hospital_admin and viewer. Registration does not accept/assign elevated roles even if a `role` field is submitted.

## Safe production test result

No login, registration, token issuance, `/auth/me`, or logout request was made because there were no authorized test credentials and the user prohibited creating test accounts. Operational list endpoints currently return 500, so database-backed authentication cannot be assumed to work merely from source code.

## Before the practical

1. Wire the existing login page to `/login` and protect dashboard/operational routes, or explicitly make the demo public by design and remove misleading “authorized account” messaging.
2. Validate login/session restoration and each protected role using staging test accounts only.
3. Decide whether public viewer registration is intended and ensure elevated roles require controlled admin provisioning.
4. Add email verification or password recovery only if required; neither currently exists. Gmail verification is not implemented.
5. Keep JWT/database secrets server-side; never place them in Vite variables or browser storage. If storage threat model requires stronger protection, consider an HttpOnly secure cookie design in a separate approved change.
