# Testing strategy

Phase 24 maps to the bootcamp quality-assurance, Flask, React and database topics. Tests
assert business outcomes and authorization boundaries rather than only checking that a page
or endpoint exists.

## Test layers

| Layer | Location | Main evidence |
| --- | --- | --- |
| Backend unit | `backend/tests/test_membership_rules_unit.py` and schema tests | Booking eligibility, limits, validation and database constraints |
| Backend services | Attendance, class, membership, notification and background-job test files | Cooldowns, branch access, capacity, waitlists, expiry, idempotency and delivery rules |
| Backend API | Auth, branch, plan, finance, reporting and security test files | HTTP validation, ownership, RBAC, filters and error status contracts |
| Frontend components/forms | `frontend/tests/design-system.test.tsx`, `auth.test.tsx`, `registration-journey.test.tsx` | Accessible controls, form validation, submitted payloads and failed-response behavior |
| Frontend routing/features | Remaining frontend test files | Protected routes and user actions against mocked API contracts |
| Core end-to-end workflow | `backend/tests/test_e2e_core_workflows.py` | Registration, login, profile validation, payment, activation, admin class creation, booking, attendance, renewal and suspension through HTTP with persisted data |

The Paystack acceptance test replaces external network calls with deterministic provider
responses. It still exercises server pricing, payment records, verification logic, invoice and
membership state transitions. A real card charge is a separate manual test-mode acceptance
step and must never run in the automated suite.

## Commands

From the project root:

```powershell
.venv\Scripts\python.exe -m pytest backend -q
.venv\Scripts\ruff.exe check backend
.venv\Scripts\ruff.exe format --check backend
cd frontend
npm.cmd test -- --run
npm.cmd run build
npm.cmd run lint
npm.cmd run format:check
```

Optional MySQL migration tests run when `MYSQL_TEST_ADMIN_URL` is configured. Ordinary
business tests use an isolated SQLite database and do not alter local demonstration data.
