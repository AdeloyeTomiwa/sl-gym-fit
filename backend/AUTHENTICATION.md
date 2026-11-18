# Authentication and role access

Phase 4 maps to React hooks/API integration, Flask REST, relational SQL and testing. Routes live in `app/modules/auth/routes.py`; services implement password, session and authorization behavior. MySQL is the source of truth and remains accessible through phpMyAdmin.

## Accounts and sessions

Register at `/register`, then log in at `/login`. Registration only creates members and requires `terms_accepted: true`; missing or false consent receives HTTP 400. The server records the accepted Terms and Privacy Policy versions in the registration audit event with the request timestamp, IP address and user agent. Passwords use bcrypt cost 12 and require 8-128 characters, limited to 72 UTF-8 bytes to prevent truncation. Email lookup is case-insensitive. Inactive/deleted accounts cannot authenticate.

Browsers use a 30-minute JWT in an HttpOnly, SameSite=Lax session cookie; no JWT is saved in localStorage/sessionStorage. Writes send the separate CSRF cookie value as `X-CSRF-TOKEN`. Use the Vite `/api` proxy locally and same-origin HTTPS in deployment. Set `JWT_COOKIE_SECURE=true` and replace development signing secrets for deployment. Login also returns a bearer token for API clients, subject to the same revocation checks.

Each token requires a matching unexpired/unrevoked MySQL session. Every protected request loads the current user and database role; token role claims are ignored. Logout revokes the current session. Password reset and the trusted role-assignment command revoke all account sessions. Pre-migration tokens are invalid. Expiry requires another login; automatic refresh is not implemented.

React checks `/auth/me` on load/focus, hides protected content on expiry/HTTP 401, and displays retry feedback on connection failure. Backend authorization applies regardless of frontend navigation. Account data is real; operations demo screens remain mocked.

## API

All paths use `/api/v1`.

| Method | Path | Behavior |
| --- | --- | --- |
| POST | `/auth/register` | Validated member registration; privileged roles rejected |
| POST | `/auth/login` | Password verification and revocable session |
| GET | `/auth/me` | Current user and expiry |
| POST | `/auth/logout` | Revoke session, clear cookies; cookie requests require CSRF |
| POST | `/auth/forgot-password` | Generic 202 acknowledgement and optional mail delivery |
| POST | `/auth/reset-password` | Consume reset token, change password, revoke sessions |

Auth POST requests except logout are limited to 10 attempts per five-minute window per endpoint/client address using MySQL, independently of Redis. Configure trusted proxy handling appropriately when deploying; forwarded headers are not blindly trusted.

Payment verification is now **POST** `/payments/verify/<reference>` because it changes state; GET returns 405. Verification and receipts require the owner, finance_admin or super_admin. Unauthorized references return 404 before gateway access.

## Role matrix

| Role | Current access |
| --- | --- |
| visitor | Anonymous public pages/auth endpoints; no authenticated session |
| member | Own account, class list/booking, own payment initialization/verification/receipt, own notifications |
| trainer | Common signed-in endpoints; no management privileges |
| branch_manager | Common endpoints plus class creation/attendance and operational branch editing within the assigned branch only |
| finance_admin | Common endpoints plus all payment verification/receipts and overview reports |
| super_admin | All implemented management endpoints, reports and audit logs |

Branch creation, branch status/plan availability, plan creation, direct membership assignment and sending arbitrary notifications are super_admin-only. Branch managers can list only their assigned branch and edit its address, contact details, opening hours and facilities. All signed-in roles can use their own member-facing endpoints. Fine-grained permission-table administration is deferred; this phase uses explicit role allowlists and ownership/branch checks.

## Staff provisioning

Register the account normally, then run locally with the virtual environment active:

```powershell
python -m flask --app backend/manage.py set-role person@example.com super_admin
python -m flask --app backend/manage.py set-role manager@example.com branch_manager --branch-id 1
```

This trusted server-owner CLI validates the branch assignment and revokes existing sessions. Legacy `admin`, `manager`, `finance` and unknown roles remain stored but cannot authenticate until explicitly reviewed/reassigned. They are not automatically promoted because earlier registration allowed privileged self-assignment.

## Password reset architecture

Random reset tokens are stored only as SHA-256 hashes, expire after 20 minutes and can be redeemed once. Reissuing invalidates prior tokens. Successful redemption atomically updates the password and revokes all sessions/outstanding reset tokens.

Configure `app.config['PASSWORD_RESET_SENDER']` with a trusted callable accepting `(email, token)` to deliver instructions pointing to `/reset-password`. No mail credentials/provider are included. With no adapter configured, requests return the generic acknowledgement but send no mail. Delivery failures do not reveal account existence in the response.

For local demonstration/manual recovery, the server owner can run:

```powershell
python -m flask --app backend/manage.py issue-password-reset person@example.com
```

Enter the printed token at `/reset-password`. Treat it as a temporary secret; do not save it in logs, source or the submission. Token lifecycle tests pass independently of email delivery; actual delivery remains an integration task.

## Database and submission

Migration `91a2b3c4d5e6` adds `auth_sessions`, `password_resets`, `auth_throttles`, user branch assignment and missing role records. Downgrade refuses to discard auth rows or branch assignments. Include the tables in the final phpMyAdmin dump, using clean demo data without active sessions or reset credentials. Follow `../SUBMISSION.md`.

References: [JWT cookies and CSRF](https://flask-jwt-extended.readthedocs.io/en/stable/token_locations.html), [persistent revocation](https://flask-jwt-extended.readthedocs.io/en/stable/blocklist_and_token_revoking.html).
