# Production readiness and deployment runbook

Phase 26 maps to the bootcamp deployment, quality-assurance, database and Git/GitHub topics. The production shape preserves the same React, Flask and MySQL application used locally.

## Runtime architecture

- Nginx serves the compiled React SPA and proxies same-origin `/api/*` requests to Gunicorn.
- Gunicorn runs the Flask application from `backend/wsgi.py`; the development server is never used in production.
- MySQL is the system of record. Redis supports queues, rate limits and caches. An RQ worker runs independently from web processes.
- TLS terminates at the cloud load balancer or ingress. Only the frontend/load balancer is public; Flask, MySQL and Redis stay on private networks.
- `/api/v1/health` is the liveness probe. `/api/v1/ready` checks MySQL and Redis and returns HTTP 503 until required dependencies are available.

For AWS, map the frontend/backend containers to ECS Fargate or an equivalent container service, MySQL to RDS Multi-AZ, Redis to ElastiCache, images to ECR, secrets to Secrets Manager, logs/alarms to CloudWatch, DNS to Route 53 and TLS certificates to ACM. An Application Load Balancer routes browser traffic to the frontend container. This changes infrastructure only; application routes and data models stay unchanged.

## Configuration and secrets

Copy `.env.production.example` to a secure deployment secret store, never to version control. Generate different random values for `SECRET_KEY` and `JWT_SECRET_KEY`. Production startup fails when signing keys are weak/missing, MySQL is not configured, Paystack mock mode is enabled, the Paystack key does not match its declared mode, the webhook secret is absent, or the callback is not HTTPS.

Set `TRUST_PROXY_HEADERS=true` only when the load balancer or Nginx overwrites forwarded headers. Secure JWT cookies, HSTS through HTTPS requests, request-size limits, generic errors, signed Paystack webhooks and backend RBAC remain enabled. Rotate every credential previously shared outside the deployment secret manager.

## Build and release

Validate locally without starting production services:

```sh
docker compose --env-file .env.production.example -f docker-compose.production.yml config
docker build -t sl-gym-backend ./backend
docker build -t sl-gym-frontend ./frontend
```

For a single-host rehearsal, create `.env.production` from the example with real secrets, then run:

```sh
docker compose --env-file .env.production -f docker-compose.production.yml up -d mysql redis
docker compose --env-file .env.production -f docker-compose.production.yml run --rm backend \
  flask --app wsgi:app db upgrade --directory migrations
docker compose --env-file .env.production -f docker-compose.production.yml up -d
```

Run migrations as one release task before increasing the backend replica count. Never run `db.create_all()` or automatic demo seeding at startup. `flask --app manage.py seed-public-demo` is idempotent and intended only for an explicitly approved empty demo environment.

GitHub Actions runs backend/frontend tests, linting, formatting and builds. Pull requests also build both production images. A `v*` tag publishes versioned images to GitHub Container Registry; an AWS deployment can consume the same immutable images from ECR after adding repository-specific AWS identity and service identifiers.

## Paystack webhook

Configure the Paystack dashboard webhook as `https://<domain>/api/v1/webhooks/paystack` and the callback as `https://<domain>/payment/verify`. Store matching mode-specific secrets in the deployment secret manager. After deployment, initialize a low-value test-mode transaction, complete it with Paystack's documented test card, confirm one payment/invoice/membership, resend the webhook and confirm idempotency.

## Monitoring and logging

Gunicorn and Nginx write logs to stdout/stderr. Flask production logs are JSON and every response includes `X-Request-ID`; request logs include method, path, status and duration. Collect container logs centrally and alert on:

- readiness failures or task restarts;
- sustained HTTP 5xx responses and latency above the agreed threshold;
- RQ failed-job growth or worker absence;
- MySQL CPU/storage/connection pressure and replica/backup failures;
- Redis memory pressure and evictions;
- Paystack verification/webhook failures.

Do not log request bodies, passwords, JWTs, database URLs or provider secrets.

## Backups and recovery

Enable RDS automated backups, point-in-time recovery, deletion protection, encryption and a retention period approved by the owner. Use `scripts/backup-mysql.sh` for an encrypted off-host logical backup where RDS is unavailable. It creates a consistent compressed dump and validates its gzip stream. Test `scripts/restore-mysql.sh` quarterly against an isolated database, then run migrations and smoke tests. Never test restoration against the live database.

Record backup time, object/checksum, retention expiry and restore-test result. Redis contains reconstructable queue/cache state and is not the source of truth for memberships or payments.

## Release checklist

1. CI is green and images are identified by an immutable tag/digest.
2. A current backup exists and a rollback image/database procedure is recorded.
3. Production secrets and HTTPS DNS/certificate are configured.
4. Run the migration task once; confirm the Alembic head.
5. Deploy backend, worker and frontend; confirm liveness and readiness.
6. Smoke-test login, catalog, registration, test-mode payment callback/webhook and admin access.
7. Confirm logs, metrics and alerts arrive; monitor errors before completing the release.

The local phpMyAdmin SQL export required for bootcamp submission remains documented in `SUBMISSION.md`; it is separate from automated production backups.

For the selected Alwaysdata deployment, use the same-origin WSGI packaging and
account configuration in [`ALWAYSDATA_DEPLOYMENT.md`](ALWAYSDATA_DEPLOYMENT.md).
It is a provider-specific deployment path; the container/AWS architecture above
remains the scale-out production target.
