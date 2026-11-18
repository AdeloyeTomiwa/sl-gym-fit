# Backend development

The canonical setup, environment, service ports, and migration commands are in [the root README](../README.md). Run root commands with the project virtual environment active.

From this directory:

```powershell
python -m pip install -r requirements-dev.txt
python -m flask --app manage.py db upgrade
python -m flask --app manage.py run --port 5000
python -m pytest -q -p no:cacheprovider
python -m ruff check .
python -m ruff format --check .
```

Use the root `docker-compose.yml` for MySQL and Redis. The local Compose file is retained as a compatible entry point; do not start both as separate projects. Do not initialize a second migration history.

The API is under `/api/v1`. Keep routes thin, business rules in services, and data access in repositories. Current tests cover health, auth happy path, mock payment handling, duplicate webhooks, migration round trips, and startup without Redis. Known authorization gaps and external integration verification are tracked in `../PROJECT_STATUS.md`.
