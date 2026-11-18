# Database

The core schema is implemented by `backend/app/models.py` and versioned Flask-Migrate revisions. See [SCHEMA.md](SCHEMA.md) for entities, relationships, constraints, archival policy, migration compatibility, and verification commands.

Apply migrations from the root with `npm run db:upgrade` (virtual environment active). Do not use `create_all` for deploying schema changes.

Use phpMyAdmin at http://localhost:8080 for database administration and the required final SQL export. Start it from the project root with `docker compose up -d mysql phpmyadmin`. It connects to this same schema, not a separate database. Follow [SUBMISSION.md](../SUBMISSION.md) for database creation/import, export and final packaging. Retain migrations for repeatable development; the instructor's submission must additionally include the SQL dump downloaded from phpMyAdmin.
