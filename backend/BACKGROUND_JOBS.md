# Background Jobs

Phase 21 uses Redis and RQ for bounded work that can run outside an HTTP request. Normal CRUD, report viewing, payment initialization, and ordinary in-app delivery remain synchronous.

## Queues and tasks

| Queue | Task |
| --- | --- |
| `notifications` | Membership-expiry batches, delayed announcements, queued provider delivery |
| `payments` | Reconcile older pending Paystack transactions in bounded batches |
| `maintenance` | Remove expired sessions, reset tokens, throttles and processed webhook history past retention |

Each task creates its own Flask application context before accessing SQLAlchemy. Business logic lives in services; `app/background_jobs.py` is the RQ entry boundary.

## Start a worker

From `backend` with the project virtual environment installed:

```powershell
..\.venv\Scripts\rq.exe worker notifications payments maintenance --with-scheduler --worker-class rq.worker.SimpleWorker --url redis://127.0.0.1:6379/0
```

`--with-scheduler` moves delayed announcements into the notification queue at their scheduled time. `SimpleWorker` supports the local Windows development environment. A deployed Linux worker can use RQ's default worker class.

## Queue operator jobs

From the project root:

```powershell
.venv\Scripts\python.exe -m flask --app backend/manage.py queue-expiry-reminders --days 7
.venv\Scripts\python.exe -m flask --app backend/manage.py queue-payment-reconciliation --age-minutes 5 --limit 100
.venv\Scripts\python.exe -m flask --app backend/manage.py queue-cleanup --retention-days 90
```

The existing `send-expiry-reminders` command remains a synchronous fallback. Redis/RQ is not required for login, checkout, member access, CRUD, or interactive reports.

Scheduled announcements are submitted through the super-admin announcement screen. If Redis is unavailable, scheduling returns HTTP 503 without affecting immediate announcement delivery.

Report generation remains synchronous because current database reports are bounded and fast. Move export-file generation to a queue only when CSV/PDF generation is implemented and measured to exceed normal request time.
