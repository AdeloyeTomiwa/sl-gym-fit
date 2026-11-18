# Administration Dashboard

Phase 17 replaces the production operations fixture with database-backed reporting.

`GET /api/v1/reports/overview` is available to `super_admin` and `finance_admin` accounts. It returns a generation timestamp and aggregates calculated from MySQL:

- total and new member accounts;
- active and expired memberships using status and expiry dates;
- all-time and current-month paid revenue in kobo;
- today's and current-month attendance;
- upcoming scheduled classes;
- pending freeze requests;
- current-month failed or abandoned payments;
- per-branch active memberships, attendance, paid revenue and upcoming classes;
- upcoming class capacity, confirmed bookings and waitlist counts;
- recent member membership/check-in state;
- six calendar months of paid revenue.

The React `/operations` dashboard, `/members` roster and `/billing` trend call this endpoint through the authenticated API client. Currency formatting happens in React, but amounts and counts always originate from the backend. Empty databases display zero and empty states rather than demonstration values.

The dashboard is operational reporting, not an accounting ledger. Revenue includes payments whose persisted status is `paid`; failed-payment metrics include `failed` and `abandoned` transactions created during the current UTC calendar month.
