# SL Gym Platform

Nigerian gym management platform: React + Vite + TypeScript, Tailwind CSS, React Router, Flask, SQLAlchemy, MySQL, Redis, and Alembic migrations.

The active roadmap follows [Moat Academy curriculum alignment](BOOTCAMP_ALIGNMENT.md). React, Flask and MySQL form the submission core; Redis/Docker are supporting infrastructure. Frontend data loading uses React hooks and native fetch; forms use controlled inputs and plain validation. Read the alignment document before continuing the original production roadmap.

## Workspace

See [authentication and access control](backend/AUTHENTICATION.md) for staff provisioning, password recovery and cookie configuration. `/register` and `/login` use real accounts and revocable MySQL sessions. The administration dashboard, member roster and billing trend use database-backed reporting.

The database-backed administrator member directory and its branch-scoping rules are documented in [member administration](backend/MEMBER_ADMINISTRATION.md).

The responsive member and administrator dashboard structure, real-data boundaries and mobile navigation are documented in [authenticated dashboards](frontend/DASHBOARDS.md).

Authenticated member profile pictures, validation, private delivery and durable production storage requirements are documented in [member dashboard](backend/MEMBER_DASHBOARD.md).

The Phase 5 visitor experience is documented in [frontend/PUBLIC_WEBSITE.md](frontend/PUBLIC_WEBSITE.md). Seed clean local catalog content with `python -m flask --app backend/manage.py seed-public-demo`, or create the full fake local dataset and documented login accounts with `python -m flask --app backend/manage.py seed-development`. See [DEVELOPMENT_SEED.md](DEVELOPMENT_SEED.md). Both commands are repeatable and store records in the same MySQL database visible through phpMyAdmin.

Canonical resource paths, methods, status codes, error envelopes, pagination, filters, sorting and compatibility aliases are defined in [API_CONVENTIONS.md](API_CONVENTIONS.md). Persisted-data ownership and server-authoritative business rules are defined in [DATABASE_RULES.md](DATABASE_RULES.md). Loading, success, empty and safe failure behavior is defined in [ERROR_HANDLING.md](ERROR_HANDLING.md). Mobile, tablet and desktop layout rules are defined in [RESPONSIVENESS.md](RESPONSIVENESS.md).

Environment file ownership, supported database variable names and browser-exposure rules are documented in [ENVIRONMENT.md](ENVIRONMENT.md).

The minimal local MySQL/Redis Compose workflow and optional phpMyAdmin tooling profile are documented in [DOCKER.md](DOCKER.md).

The required pre-change status check, narrow edit scope, diff review and logical commit rules are documented in [GIT_DISCIPLINE.md](GIT_DISCIPLINE.md).

The required reproduce-to-regression-test process for defects is documented in [BUG_WORKFLOW.md](BUG_WORKFLOW.md).

Architecture boundaries, the no-placeholder completion gate and the current bounded debt register are documented in [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md).

Implementation tradeoffs follow the ordered correctness-to-developer-experience policy in [DECISION_RULE.md](DECISION_RULE.md), with payment security and data integrity treated as non-negotiable.

Routine reversible choices follow the proceed-by-default policy in [AUTONOMY_RULE.md](AUTONOMY_RULE.md); user input is reserved for material or irreversible decisions.

Feature status follows the integrated frontend-to-documentation acceptance gate in [COMPLETION_STANDARD.md](COMPLETION_STANDARD.md); a page, button, endpoint or table alone is partial implementation.

Overall project sign-off requires the six browser and provider journeys in [FINAL_ACCEPTANCE.md](FINAL_ACCEPTANCE.md). Current automated coverage does not by itself declare the project complete.

Every brick uses the mandatory read-to-continue sequence in [WORKING_LOOP.md](WORKING_LOOP.md); testing and verification are never optional.

The latest full documentation-to-code comparison and ordered remaining plan are recorded in [REPOSITORY_AUDIT.md](REPOSITORY_AUDIT.md).

For database administration, run `docker compose --profile tools up -d --wait mysql phpmyadmin`, then open http://localhost:8080 and log in with local development user/password `slgym` / `slgym`. Select `sl_gym`. See [bootcamp submission instructions](SUBMISSION.md) for creating/importing a database, exporting SQL through phpMyAdmin, and preparing the final ZIP without virtual environments or email credentials.

- `frontend/`: primary React application (npm lockfile included).
- `backend/`: Flask API; routes -> services -> repositories -> SQLAlchemy.
- `backend/migrations/`: versioned database schema.
- `apps/web/`: legacy Next.js reference, not part of the active runtime.

## Prerequisites

Use Node.js 22.12+ and Python 3.12+ (CI uses Node 22/Python 3.12), plus Docker Compose v2 and a running Docker engine for infrastructure. Python 3.14 was used for local verification.

## Setup (PowerShell, from the project root)

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements-dev.txt
npm --prefix frontend ci
# Copy only when absent; preserve existing local configuration.
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
docker compose up -d --wait mysql redis
npm run db:upgrade
```

On POSIX shells, activate with `source .venv/bin/activate` and copy missing env files with `cp -n`. Run subsequent backend commands with that virtual environment active.

The committed Compose configuration is for local development. It publishes MySQL and Redis on loopback only and persists data in named volumes. Backend defaults and `backend/.env.example` use the Compose application account `slgym:slgym`. Existing `.env` files take precedence over defaults; check their connection URL if migration authentication fails. MySQL 8 authentication support is included through `PyMySQL[rsa]`.

## Independent development servers

In separate terminals, from the root:

```powershell
# Terminal 1: frontend (backend need not be running)
npm run dev

# Terminal 2: activate the virtual environment, then backend
npm run dev:backend
```

| Service  | Development address          |
| -------- | ---------------------------- |
| Frontend | http://localhost:5173        |
| Backend  | http://localhost:5000        |
| API      | http://localhost:5000/api/v1 |
| MySQL    | localhost:3306               |
| Redis    | localhost:6379               |

Vite uses strict port 5173 and proxies `/api` to Flask on port 5000. The browser API base defaults to `/api/v1`; `frontend/.env.example` uses the same value. Keep it relative for local proxying. Backend environment values load from `backend/.env` without overriding already-set process variables.

The backend can start and answer `/api/v1/health` without MySQL or Redis. Database endpoints need a running, migrated MySQL instance. If a database request cannot connect, the API returns HTTP 503 with a clear temporary-unavailability message instead of an internal-server-error page. Start Docker Desktop, run `docker compose up -d --wait mysql redis`, and apply `npm run db:upgrade` before logging in. Start phpMyAdmin separately with the optional `tools` profile when database administration is needed. Redis is optional at startup and connection attempts have timeouts. Health reports application liveness; `python backend/verify_infrastructure.py` performs the MySQL and Redis readiness checks. The operations overview uses live API/database data; only the legacy lead-registration demonstration remains local-only.

## Verification

```powershell
npm run build
npm run lint
npm run lint:backend
npm run format:check
npm test
Invoke-RestMethod http://localhost:5000/api/v1/health
Invoke-RestMethod http://localhost:5173/api/v1/health
```

`npm run format` applies Prettier to the frontend and Ruff to Python. Existing source was normalized when introducing these checks. CI runs build, lint, formatting, and backend tests. Tests use isolated SQLite and mock Paystack, including migration upgrade/downgrade/re-upgrade with schema comparison. They do not replace MySQL or real gateway verification.

## Migrations

Apply the committed baseline with `npm run db:upgrade`; do not run `db init` again or use `create_all` for schema deployment. For a later model change:

```powershell
python -m flask --app backend/manage.py db migrate --directory backend/migrations -m "describe schema change"
# Review the generated revision before applying it.
npm run db:upgrade
python -m flask --app backend/manage.py db current --directory backend/migrations
```

The baseline targets an empty database. An existing database created with `create_all` requires schema reconciliation before adoption; do not blindly stamp or drop it. Downgrade destroys tables/data and should be exercised only against disposable test databases.

See `DEVELOPMENT_METHOD.md` for the mandatory brick workflow and update `PROJECT_STATUS.md` after each meaningful milestone.

## Production deployment

See [PRODUCTION.md](PRODUCTION.md) for strict environment configuration, Gunicorn/Nginx containers, migration and seed policy, AWS service mapping, CI image delivery, health/readiness probes, logging, Paystack webhook setup, backup/restore and the release checklist. Local Docker Compose remains development-only; `docker-compose.production.yml` is the production rehearsal topology. The prepared Alwaysdata WSGI deployment is documented in [ALWAYSDATA_DEPLOYMENT.md](ALWAYSDATA_DEPLOYMENT.md).

## Recover interrupted infrastructure downloads

If Docker Hub pulls stall or fail with `unexpected EOF`, run from the project root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start-infrastructure.ps1 -UseEcrMirror
.\.venv\Scripts\python.exe -m flask --app backend/manage.py db upgrade --directory backend/migrations
.\.venv\Scripts\python.exe backend/verify_infrastructure.py
```

The recovery script pulls Redis 7.2 and MySQL 8.4 one at a time with up to three attempts, using the [Docker Official Images mirror on ECR Public](https://www.docker.com/blog/news-from-aws-reinvent-docker-official-images-on-amazon-ecr-public/). It tags the successfully downloaded images with the names used by Compose, starts the services without another pull, and waits for health checks. Omit `-UseEcrMirror` to use Docker Hub. It preserves existing volumes and records; it does not prune Docker data or reset databases. The script manages infrastructure only; apply migrations separately after inspecting any existing database.

The live verifier uses `backend/.env` (or process overrides), checks MySQL connectivity, model/schema agreement and migration head, then Redis PING, cache/TTL, and rate-limit allow/reject behavior. Its Redis probes have unique keys and are removed afterward. It does not alter application records. The local MySQL URI should match the Compose application account in `backend/.env.example`. Restart an already-running Flask process after changing its environment or bringing Redis online.

Verified on 2026-09-22: both containers healthy on loopback ports 3306/6379, all 12 MySQL tables at `ec7fde5df5af`, live Redis checks passing, and migration downgrade/re-upgrade verified on a separate disposable MySQL database. See `PROJECT_STATUS.md` for evidence.

## Core MySQL schema

See [database/SCHEMA.md](database/SCHEMA.md) for the 22-table schema, relationships, constraints, archival policy, and populated migration verification. Apply the current migration head with `npm run db:upgrade`; the core-schema revision requires an online database connection for its data checks.
