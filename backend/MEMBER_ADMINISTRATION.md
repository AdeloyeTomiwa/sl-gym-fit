# Member administration

The first member-management brick provides a real directory and read-only detail workflow.

## API

Both endpoints require `super_admin` or `branch_manager`:

- `GET /api/v1/members`
- `GET /api/v1/members/<member_id>`

Directory filters:

- `search`: name, email, phone or membership number
- `account_status`: `all`, `active` or `suspended`
- `page`: positive page number
- `per_page`: 1–100, default 20
- `branch_id`: optional for super administrators

Branch managers are always forced to their assigned branch regardless of a submitted branch filter. An out-of-scope detail request returns 404 so it does not disclose another branch's member record.

Responses include account state, profile/contact identifiers and the current membership plan, calculated status, home branch and dates. Password hashes, session data, payment-provider secrets and emergency contact details are omitted.

## Frontend

`/members` supports super administrators and branch managers. It includes loading, retryable error, empty, filtered, paginated and member-detail states. Data comes from the member API rather than the limited recent-member dashboard dataset.

## Scope boundary

This brick is read/list/detail only. Staff member creation, profile mutation, renewal/freeze/payment drill-down and access changes are separate bricks because they require distinct validation, authorization and audit acceptance.
