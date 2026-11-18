# Freeze Requests

Phase 16 implements backend-controlled membership freezes.

## Member workflow

- Members submit a reason and requested start/end dates through `POST /api/v1/memberships/freeze-requests`.
- `GET /api/v1/memberships/me` returns the request history, decision, reviewer, review notes and timestamps.

The backend selects the member's active membership and reads `freeze_enabled`, `freeze_min_days` and `freeze_max_days` from its plan. It rejects past starts, dates beyond membership expiry, durations outside plan limits and a second pending request. React never submits a membership ID, status, extension or new expiry.

## Administrative processing

- `GET /api/v1/admin/freeze-requests` returns the full request and audit history. Branch managers see only their assigned branch.
- `PATCH /api/v1/admin/freeze-requests/<id>` accepts only `approved` or `rejected` and optional review notes.

The backend locks the request during review and refuses a second decision. Approval calculates the inclusive requested duration and extends the membership expiry by that number of days. Rejection does not change membership dates.

Request and review actions are recorded in `audit_logs` with actor, timestamp, requested dates, reason, decision, notes, adjustment days and resulting membership expiry. The `/admin/freeze-requests` screen exposes this history alongside pending and processed requests.
