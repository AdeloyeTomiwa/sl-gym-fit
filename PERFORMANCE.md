# Performance review

Phase 25 maps to the bootcamp topics for database design, API integration, responsive web
delivery and quality assurance. Changes in this phase address measured costs only.

## Measurements and changes

| Area | Evidence before | Change | Evidence after |
| --- | --- | --- | --- |
| Admin overview queries | Branch metrics issued four queries per branch; recent members issued two or more queries per member | Replaced loop queries with grouped aggregates and bounded bulk lookups | Six-branch/member regression fixture stays at five branch queries and three recent-member queries |
| Initial JavaScript | One 395.93 KB file, 114.92 KB gzip | Lazy-loaded public detail, member, trainer and admin route modules | Initial file is 298.39 KB, 93.98 KB gzip; feature chunks load on navigation |
| Brand image | 1,254×1,254 PNG, 929,254 bytes | Resampled to the largest useful display class plus headroom | 512×512 PNG, 227,730 bytes; 75.5% smaller |
| Public catalog transfer | Every navigation returned the full JSON document | Added a 60-second public browser cache and ETag conditional handling | Conditional request returns HTTP 304 with an empty body |
| Local catalog latency | Measured after implementation over 20 localhost requests | No server-side Redis cache added because the dataset is small | Average 88 ms, p95 93 ms through the Flask development server |

## Database and API review

The local MySQL dataset remains small: 7 users, 3 memberships, 10 payments, 3 classes,
2 bookings, 1 attendance record, 25 notifications and 50 audit logs at review time. The
schema already has unique or composite indexes for authentication email, membership status,
payment reference/user/status/date, class branch/start, booking class/status, attendance
branch/time, notification user/status/date and audit entity/date searches.

No migration was added. At these row counts, speculative indexes would add write and storage
cost without a measured improvement. Recheck query plans when a table reaches roughly 10,000
rows or when production p95 latency exceeds 300 ms. Finance transactions and audit logs are
already paginated. Dashboard recent lists are bounded. Export-oriented report datasets remain
unpaginated so they preserve their current contract; introduce cursor pagination before those
datasets grow large or are exposed without narrow date filters.

## Request and cache behavior

React development `StrictMode` intentionally repeats mount effects and can show duplicate
requests during local development. Production builds do not repeat those effects. Independent
screens still refresh mutable account and operational data when mounted, which avoids serving
stale membership, payment or attendance state. Only the public catalog receives browser-cache
headers because a short stale window is acceptable there.

Redis remains optional for ordinary requests and is not placed in the critical catalog path.
It continues to support bounded background jobs and nonessential cache/rate-limit helpers.
API mutation responses and authenticated data retain `Cache-Control: no-store`.

## Verification

Run the query regression independently:

```powershell
.venv\Scripts\python.exe -m pytest backend/tests/test_performance.py -q
```

Use `npm.cmd run build` in `frontend` to inspect production chunk sizes. Performance limits
are regression checks rather than promises about production latency, which also depends on
hosting, TLS, network distance and database volume.
