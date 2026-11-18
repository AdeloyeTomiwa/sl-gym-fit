# Security hardening

Phase 23 maps to the bootcamp topics for Flask, authentication, database safety,
API validation, testing and deployment configuration.

## Controls in place

- Passwords use bcrypt with cost 12. Public registration cannot select a privileged role.
- JWT access tokens expire after 30 minutes. Browser authentication uses HttpOnly,
  SameSite=Lax cookies with CSRF protection, while server-side session records support
  logout, expiry and revocation after password or role changes.
- Every protected endpoint enforces authentication and role/branch/payment ownership on
  the backend. The React router is only a user-interface convenience.
- Auth attempts are rate limited in the database. SQLAlchemy and Marshmallow provide
  parameterized queries and bounded input validation. API request bodies are limited to
  1 MiB by default.
- The app intentionally exposes no cross-origin CORS headers. Frontend requests use the
  same origin through the Vite/deployment proxy. Set `TRUST_PROXY_HEADERS=true` only
  behind a controlled reverse proxy that overwrites forwarded headers.
- API responses receive anti-sniffing, anti-framing, referrer, permissions and restrictive
  API content-security headers. HTTPS responses receive HSTS. The frontend document also
  defines a restrictive CSP and referrer policy.
- Paystack initialization, verification and refunds stay on the server. Webhooks require
  JSON and an HMAC-SHA512 signature, use constant-time comparison, and persist an
  idempotency record before processing. Membership activation uses verified provider data.
- Unexpected exceptions return a generic response. Logs record the traceback for operators
  without returning it to the caller. Request bodies, passwords and provider secrets are
  not logged.
- There are no file-upload endpoints. If uploads are added later, require content-type and
  signature validation, generated filenames, size limits, isolated storage and malware
  scanning before serving files.

## Secrets and deployment

Keep `.env` files outside version control. Set unique random `SECRET_KEY` and
`JWT_SECRET_KEY` values of at least 32 characters. Enable `SECURITY_STRICT_MODE=true` and
`JWT_COOKIE_SECURE=true` in HTTPS deployments. Store database, Paystack, SMTP and webhook
credentials in the host secret manager, rotate exposed credentials, and exclude them from
the bootcamp submission ZIP. Never put a Paystack secret in a `VITE_` variable.

The default development stack uses HTTP and therefore cannot enable Secure cookies or HSTS.
Production must terminate TLS and send requests to Flask through a trusted proxy. This
review is application hardening and does not replace dependency and infrastructure patching.
