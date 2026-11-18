# API conventions

All application endpoints are versioned below `/api/v1`. Canonical resource prefixes are:

`auth`, `users`, `members`, `branches`, `plans`, `memberships`, `payments`, `invoices`, `classes`, `attendance`, `trainers`, `personal-training`, `guest-passes`, `freezes`, `notifications`, and `reports`.

Operational `/health` and `/ready` probes and the aggregated read-only `/public/catalog` endpoint are deliberate exceptions. Paystack delivery is canonical at `/payments/webhooks/paystack`.

## HTTP and response rules

- `GET` reads resources, `POST` creates resources or starts named server actions, `PUT` replaces a complete editable resource, `PATCH` changes part of a resource, and `DELETE` removes or cancels it.
- Successful creation returns `201`; successful reads/actions return `200`; successful deletion may return `200` when the resulting state is useful or `204` when no body is needed.
- Invalid input is `400`, missing/expired authentication is `401`, denied access is `403`, missing records are `404`, conflicts are `409`, throttling is `429`, upstream provider failure is `502`, and unavailable required infrastructure is `503`.
- Error JSON always contains `error` for a human-readable message and `code` for a stable machine-readable category. Validation failures use `code: validation_error` and add field-level `details`.
- JSON field and query names use `snake_case`. Dates use ISO `YYYY-MM-DD`; timestamps use ISO 8601 UTC values.

Example validation response:

```json
{
  "error": "Validation failed",
  "code": "validation_error",
  "details": { "email": ["Not a valid email address."] }
}
```

## Collections

Large administrative collections use `page` and `per_page`; `page` starts at 1 and `per_page` is capped at 100. Their response contains `items` and a `pagination` object containing `page`, `per_page`, `pages`, and `total`.

Filtering uses explicit query parameters such as `status`, `branch_id`, `date_from`, `date_to`, `search`, `action`, `entity_type`, and `actor_user_id`. Sorting uses `sort=field` for ascending and `sort=-field` for descending. Payment lists allow `created_at`, `amount_kobo`, and `status`; audit history allows `created_at`. Unsupported sort/filter values return `400` instead of being silently accepted. Small reference lists such as branches and plans remain unpaginated.

## Canonical paths

- `/members` and `/members/{id}` for the paginated, searchable, staff-authorized member directory
- `/members/me/profile`, `/members/me/profile-photo`, and `/members/me/dashboard`
- `/branches` and `/branches/{id}`
- `/plans` and `/plans/{id}`
- `/payments`, `/payments/{id}`, `/payments/{reference}/verify`, and `/payments/{id}/refund`
- `/invoices/{reference}` and `/invoices/{reference}/receipt`
- `/classes/{id}/bookings` and `/classes/{id}/bookings/me`
- `/attendance`, `/attendance/report`, and `/attendance/manual-check-in`
- `/trainers/me/profile` and `/trainers/me/availability`
- `/guest-passes` and `/guest-passes/redemptions`
- `/freezes` and `/freezes/{id}`
- `/notifications/announcements`
- `/reports/{report_name}` and `/reports/audit-logs`

Earlier `/admin/...`, singular `/member/...` and `/trainer/...` paths remain temporary compatibility aliases. The React application uses the canonical paths. Remove aliases only in a future announced API version or after consumers have migrated; do not silently repurpose them.
