# Environment variables

Environment files are split by runtime so browser-safe configuration cannot be confused with backend credentials.

## Files

| File | Purpose | Commit status |
| --- | --- | --- |
| `.env.example` | Root Docker Compose development names and safe placeholders | Committed |
| `.env` | Optional local Compose overrides | Ignored |
| `backend/.env.example` | Complete Flask development template | Committed |
| `backend/.env` | Local Flask database, signing, Paystack and mail values | Ignored |
| `frontend/.env.example` | Browser-safe Vite template | Committed |
| `frontend/.env` | Local browser-safe Vite values | Ignored |
| `.env.production.example` | Sanitized production deployment template | Committed |

Copy the relevant example to `.env` and replace placeholders locally. Never commit populated `.env` files.

## Backend database settings

Flask resolves its database configuration in this order:

1. `DATABASE_URL`
2. `SQLALCHEMY_DATABASE_URI` for compatibility with older local installations
3. a URL assembled from `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER` and `MYSQL_PASSWORD`
4. credential-free local SQLite when no MySQL configuration exists

Passwords assembled from `MYSQL_*` values are URL-encoded. Production uses `DATABASE_URL`; deployment secrets should come from AWS Secrets Manager or the selected cloud secret store.

## Backend-only values

These values must remain on Flask, the worker or managed infrastructure:

- `DATABASE_URL` and `MYSQL_*` credentials
- `SECRET_KEY` and `JWT_SECRET_KEY`
- `PAYSTACK_SECRET_KEY` and `PAYSTACK_WEBHOOK_SECRET`
- `SMTP_USERNAME` and `SMTP_PASSWORD`
- infrastructure credentials and private service URLs

`PAYSTACK_PUBLIC_KEY` is supported as non-secret configuration, but the current application redirects to Paystack's server-created hosted checkout URL and does not need to expose that key to React.

## Frontend values

Vite exposes every `VITE_*` value to downloaded browser JavaScript. The frontend currently needs only:

```text
VITE_API_BASE_URL=/api/v1
```

Never create variables such as `VITE_PAYSTACK_SECRET_KEY`, `VITE_DATABASE_URL`, `VITE_JWT_SECRET_KEY` or `VITE_SMTP_PASSWORD`. A public provider identifier may use a `VITE_` prefix only if browser code actually needs it and it is safe to publish.

## Production checks

Production startup rejects weak signing secrets, non-MySQL storage, mock Paystack, key/mode mismatch, missing webhook verification and insecure callback URLs. Keep `.env.production.example` sanitized and inject real values at deployment time rather than baking them into images or frontend bundles.
