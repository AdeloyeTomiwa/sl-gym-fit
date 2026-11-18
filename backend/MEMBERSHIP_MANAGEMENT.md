# Membership Management

Membership status and access are calculated on the backend. Persisted dates use UTC. Before returning membership data or evaluating class/check-in access, the service synchronizes these states:

- `expired` when the end date has passed;
- `pending` when a paid renewal starts in the future;
- `frozen` during an approved freeze window;
- `active` when the membership is within its paid period and has no current freeze;
- `cancelled` or `suspended` until staff changes that state.

## Member endpoints

- `GET /api/v1/memberships/me` returns current details, calculated access, history, freeze requests and active plans.
- `POST /api/v1/memberships/renew` initializes a Paystack renewal for the current plan or supplied active plan.
- `POST /api/v1/memberships/change-plan` initializes a Paystack plan change.
- `POST /api/v1/memberships/freeze-requests` validates and records a request within the plan's freeze allowance.

Renewal and plan-change requests do not alter membership access during checkout. The payment stores its membership action and source membership. Only verified payment fulfillment creates the dated renewal or cancels the previous membership and activates the changed plan. Renewal and plan-change charges omit the one-time joining fee.

## Freeze review

- `GET /api/v1/admin/freeze-requests` lists pending requests for super admins or the branch manager's assigned branch.
- `PATCH /api/v1/admin/freeze-requests/<id>` approves or rejects one pending request.

Approval extends membership expiry by the inclusive approved freeze duration. Branch managers cannot review another branch's requests and cannot review any request without a managed branch assignment.

The `/membership` frontend route presents details, access state, renewal, plan changes, freeze submission, request status and membership history. The backend remains authoritative for prices, eligibility, dates and status.
