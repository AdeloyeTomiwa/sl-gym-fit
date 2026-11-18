# Membership plans

Membership plans are stored in MySQL and exposed through Flask. React does not contain plan prices; public cards, order review and the administration screen read integer-kobo amounts from the API.

## Administration API

All routes use `/api/v1` and require `super_admin` unless marked public.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/public/catalog` | Active plans and their database prices/benefits |
| GET | `/admin/membership-plans` | All current plans, including inactive records |
| POST | `/admin/membership-plans` | Create a complete plan |
| PATCH | `/admin/membership-plans/<id>` | Edit price, benefits, access or status |

The earlier `POST /membership-plans` remains as a compatible super-admin route and uses the same schema and service.

Plans include duration, price, joining fee, weekly class limit, class/all-day access, monthly guest passes, freeze enablement and min/max days, status, and branch scope. `all` has no branch associations, `single` requires exactly one active branch, and `selected` requires at least one. Flask validates these rules and MySQL constraints protect numeric ranges and allowed status/scope values.

The `/admin/plans` screen converts entered naira to integer kobo before submission. Payment initialization ignores client totals and calculates the current plan price plus joining fee on the server.
