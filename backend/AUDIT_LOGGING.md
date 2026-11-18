# Audit Logging

Phase 22 records sensitive administrative actions in the append-only application audit history.

Every event includes the actor ID, action, entity type, entity ID, UTC timestamp and relevant before/after or workflow metadata. When an action occurs during an HTTP request, the shared audit service also records the source IP, truncated user agent, HTTP method and request path. `X-Forwarded-For` is used when supplied by a trusted deployment proxy; otherwise the direct remote address is stored.

Covered actions include member creation/profile updates, membership creation and changes, payment initialization/verification/refunds, freeze requests and decisions, class/branch/plan changes, announcements, attendance operations, role changes, branch assignments, user suspension/reactivation, webhooks and background-job scheduling.

Only `super_admin` can access `GET /api/v1/admin/audit-logs` or the `/admin/audit-logs` screen. Filters support action text, entity type, actor ID, date range and pagination. The legacy `/api/v1/audit-logs` path remains compatible and uses the same protected response.

`PATCH /api/v1/admin/users/<id>` is the audited access-management boundary. It can change role, active state and branch assignment, revokes sessions after role/status changes, requires a branch assignment for branch managers, and prevents a super administrator from suspending or demoting their own account.

There are no API routes for updating or deleting audit records.
