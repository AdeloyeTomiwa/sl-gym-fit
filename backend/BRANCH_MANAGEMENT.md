# Branch management

Phase 6 provides MySQL-backed administration for gym locations across Nigeria. A branch stores city and state/FCT separately and uses the ISO `NG` country code, so no Lagos-only rule is embedded in the schema or service layer.

## API

All routes use `/api/v1` and database-backed authentication.

| Method | Path | Access |
| --- | --- | --- |
| GET | `/admin/branches` | Super admin sees all; branch manager sees the assigned branch |
| POST | `/admin/branches` | Super admin |
| PATCH | `/admin/branches/<id>` | Super admin; assigned branch manager for operational fields |
| GET | `/public/branches/<id>` | Public active-branch detail |

Create and update payloads support name, city, state/FCT, address, phone, opening-hours object, facilities list, status, and available plan IDs. Only super admins may change status or plan availability. The service validates plan IDs and enforces assignment scope independently of React route protection.

Plans with `branch_scope=all` allow every active branch. `single` and `selected` plans use `plan_branches`; class booking and attendance reject access outside those associations.

## Database and UI

Migration `a4b5c6d7e8f9` adds `branches.state`, `branches.country_code`, and the state index. The database remains available in phpMyAdmin at `http://localhost:8080`. The authenticated `/admin/branches` screen supports create/edit flows, status, hours, facilities, phone/address, and plan selection with role-aware controls.
