# Reporting

Phase 19 provides database-backed operational reports at `GET /api/v1/reports/<report_name>`.

Supported names are `membership`, `revenue`, `attendance`, `class_utilization`, `branch_performance`, `trainer_performance`, `membership_expiry`, and `payment_status`.

Common query parameters:

- `date_from` and `date_to` use `YYYY-MM-DD`; the default is the latest 30-day window.
- `branch_id` limits results to one branch.
- `expiry_days` controls the membership-expiry window from 1 to 365 days.

Every response contains `report`, `generated_at`, normalized `filters`, typed `columns`, `rows`, and `summary`. Column entries contain a stable key, display label, and value type (`text`, `status`, `date`, `datetime`, `number`, `money`, or `percent`). A future CSV or PDF adapter can therefore consume the response without recreating report calculations in the frontend.

Backend access is limited to `super_admin`, `finance_admin`, and `branch_manager`. Branch managers are always scoped to their assigned branch, even if another `branch_id` is submitted. The React screen at `/reports` uses the same response contract for all report tables.
