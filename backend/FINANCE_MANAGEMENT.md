# Payment and Finance Management

Phase 18 adds a database-backed finance workspace at `/billing` for `finance_admin` and `super_admin` accounts.

## API

- `GET /api/v1/admin/payments` lists transactions and invoice records. It accepts `status`, `branch_id`, `date_from`, `date_to`, `search`, `page`, and `per_page`.
- `GET /api/v1/admin/payments/<id>` returns transaction, member, plan, branch, invoice, receipt, and membership activation details.
- `POST /api/v1/admin/payments/<id>/refund` requests a full Paystack refund. It accepts paid transactions only, is idempotent for already-refunded transactions, records the gateway response, voids the invoice, and creates an audit log.

All three endpoints enforce backend RBAC. Member and branch-manager sessions receive HTTP 403.

Refunding a payment does not automatically cancel or alter the activated membership. Membership access remains an explicit administrative decision so a gateway refund cannot silently manipulate membership dates.

The Paystack secret remains backend-only. Test mode uses the configured test secret; automated tests use the existing mock adapter and never contact Paystack.
