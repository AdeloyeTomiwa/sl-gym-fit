# Development Docker workflow

Docker Compose supplies local infrastructure for SL Gym&Fit. React and Flask run directly on the development machine, so ordinary source changes do not require rebuilding application containers.

## Canonical configuration

Run Compose from the project root. The canonical development file is `docker-compose.yml`.

The default infrastructure contains:

- MySQL 8.4 on `127.0.0.1:3306`
- Redis 7.2 on `127.0.0.1:6379`
- named volumes for database and Redis persistence
- health checks for both services

Start only the required infrastructure:

```powershell
docker compose up -d --wait mysql redis
```

Inspect it:

```powershell
docker compose ps
python backend/verify_infrastructure.py
```

Stop containers while preserving data:

```powershell
docker compose stop mysql redis
```

## Optional phpMyAdmin tool

phpMyAdmin is retained for the bootcamp database workflow but is outside the default service set. Start it explicitly when administering or exporting MySQL:

```powershell
docker compose --profile tools up -d --wait mysql phpmyadmin
```

Open `http://localhost:8080`. Follow `SUBMISSION.md` for the final SQL export.

## Environment and data safety

Development credentials come from the root `.env` when present and otherwise use the non-production defaults shown in `.env.example`. Compose binds published ports to loopback so these services are not exposed on every network interface.

Named volumes preserve data across container restarts and ordinary `docker compose down`. Do not use `docker compose down --volumes` unless local database deletion is intentional.

## Application containers

Development does not require frontend or backend containers. This keeps the React and Flask feedback loop simple. Production-ready backend and frontend images and the rehearsal topology remain in `backend/Dockerfile`, `frontend/Dockerfile` and `docker-compose.production.yml`; see `PRODUCTION.md`.

The compatibility file at `backend/docker-compose.yml` mirrors the infrastructure definitions for older commands. New documentation and automation should use the root file.
