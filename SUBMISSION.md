# Moat Academy Python submission

These requirements were provided by the student on 2026-09-23 and override earlier submission assumptions. Prepare the final package after the app is finished, not from an incomplete development snapshot.

## Database administration with phpMyAdmin

From the project root, run `docker compose --profile tools up -d --wait mysql phpmyadmin` and open http://localhost:8080. Log in with the local development MySQL account `slgym` and password `slgym`. Select `sl_gym`. phpMyAdmin is configured to connect to the same MySQL service as Flask; it does not store a separate copy of the data. The web interface is bound to this computer only.

The existing database and tables were created by Compose/migrations before this instruction. They are retained and can now be managed/exported through phpMyAdmin. Do not recreate or drop them to change administration tools. Continue recording schema changes as migrations so the Flask models and SQL schema remain consistent.

On a fresh installation, phpMyAdmin's Databases tab can create `sl_gym` with `utf8mb4_unicode_ci` using a database account with CREATE privileges. The supplied Compose installation already creates it. For a submission restore, select the empty database and use Import to load the SQL dump. Point Flask's DATABASE_URL at that same MySQL server/database. Do not import over a populated development database. The current schema uses MySQL 8.4; compatibility with an instructor's different MySQL/MariaDB version must be checked before final submission.

If Docker Hub downloads stall, use the official-image mirror recovery:

```powershell
docker pull public.ecr.aws/docker/library/phpmyadmin:5.2-apache
docker tag public.ecr.aws/docker/library/phpmyadmin:5.2-apache phpmyadmin:5.2-apache
docker compose up -d --pull never mysql phpmyadmin
```

## Final SQL export

1. Finish and verify the core app. Use submission/demo data without personal secrets.
2. Log in to phpMyAdmin and select `sl_gym`, then Export.
3. Choose Custom, all application tables plus `alembic_version`, SQL format, structure AND data, and save output to a file. Export this database only, not the MySQL system databases or user accounts.
4. Save the downloaded file as `sl_gym.sql`. It must be exported through phpMyAdmin as instructed; migration files alone are not the submission dump.
5. Test importing that dump into a separate empty database through phpMyAdmin, then verify tables, records and application startup against the restored copy. Never test a restore over the original database.

Official reference: [phpMyAdmin import/export documentation](https://docs.phpmyadmin.net/en/latest/import_export.html).

## Package layout

Replace `your_name` with your actual name in the instructor's underscore format; `emma_whyte` was only their example.

```text
your_name/
  SL_GYM/                 # cleaned project source, README and configuration examples
    requirements.txt      # forwards to the maintained backend dependency list
    backend/
      requirements.txt    # current pinned Python dependencies
    frontend/
      package.json
      package-lock.json
    ...
  sl_gym.sql              # final phpMyAdmin download
```

Create `your_name.zip` containing that outer folder. Include project source, migrations, package manifests/lockfile, setup instructions and updated requirements. The recipient can run `python -m pip install -r requirements.txt` from SL_GYM in a newly created environment.

Exclude `.venv`, `venv`, any other virtual environment, `node_modules`, `.git`, caches, local logs, `.tools`, local database volumes, previous archives and real `.env` files. Include only sanitised `.env.example` templates. Review source, configuration, fixtures, documentation and SQL data for Gmail/SMTP passwords, app passwords, OAuth tokens and other credentials; removing a `.env` file alone is not a complete review. Do not include real member/payment data in the demo dump.

Before packaging, check `python -m pip check` and reproduce installation/tests using the declared requirements. Do not replace requirements with an indiscriminate freeze of an unrelated global Python installation.

## Delivery after completion

The supplied instruction is to upload `your_name.zip` to Google Drive and send its accessible link to `moatacad@gmail.com`. Verify the recipient can access the file. Record final checks, dump restore evidence, archive name and delivery status in PROJECT_STATUS.md. No final export, archive or delivery has been performed during setup.

