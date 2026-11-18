# Core database schema

Phase 4 adds three authentication tables (`auth_sessions`, `password_resets`, `auth_throttles`) and `users.managed_branch_id` at revision `91a2b3c4d5e6`. Phase 6 revision `a4b5c6d7e8f9` adds indexed Nigerian state/FCT and ISO country fields to branches. Phase 8 revision `b5c6d7e8f9a0` binds pending payments to the selected home branch. Phase 14 revision `e8f9a0b1c2d3` adds `trainer_availability`, bringing the model table count to 26. Revision `f9a0b1c2d3e4` adds encrypted guest-pass token storage without adding a table. See [authentication architecture](../backend/AUTHENTICATION.md).

SQLAlchemy models in `backend/app/models.py` and Alembic revisions in `backend/migrations/versions/` are authoritative. Target: MySQL 8.4 (InnoDB). SQLite is used for fast tests, with foreign keys enabled for model/constraint tests; live MySQL tests verify populated migrations and database enforcement.

## Inventory

The schema has 22 application tables: the 18 requested entity tables, two association tables, and the existing receipt/webhook tables. Every entity has an integer primary key; association tables use composite primary keys.

| Table | Purpose and relationships |
| --- | --- |
| users | Unique email; one role via FK `role -> roles.name`; account active flag; profile, memberships, payments, trainer relationship |
| roles | Unique stable name, description; permission collection |
| permissions | Unique permission code, description |
| role_permissions | Unique `(role_id, permission_id)` pair |
| member_profiles | One per user; unique membership number; phone, DOB, emergency contact, goals, photo, preferred branch |
| branches | Name, city, indexed state/FCT, country code, address/contact, coordinates, opening hours/facilities JSON; active/inactive |
| membership_plans | Unique name; prices in integer kobo, duration, weekly booking limits, joining fee, guest/freeze/access rules |
| plan_branches | Unique `(plan_id, branch_id)` association for selected/single-branch plans |
| memberships | User, plan, optional home branch, validity dates and lifecycle status |
| payments | User/plan/home branch, optional invoice and activated membership; unique gateway reference; verification payload and settlement timestamps |
| invoices | Unique invoice number; user/optional membership, total in kobo, currency, line-item snapshot, due/issued/paid dates; multiple payment attempts |
| classes | Branch, optional normalized trainer, legacy trainer-name snapshot, scheduled start/end, capacity/status |
| class_bookings | User/class; unique pair, lifecycle status; cancellation/rebooking updates the same record |
| attendance | Member/staff validator, optional class/branch; must have a location; check-in/out, method/status; unique member/class when class is present |
| trainers | One trainer profile per user, optional primary branch, bio, certification/specialty JSON, status |
| personal_training_sessions | Member/trainer/branch, ordered start/end, lifecycle status, notes |
| guest_passes | Membership/branch, guest details, unique token hash (not raw bearer token), validity/use timestamps and status |
| freeze_requests | Membership, ordered inclusive dates, reason, reviewer and decision timestamps/status |
| notifications | User, channel, lifecycle, read/sent timestamps |
| audit_logs | Optional actor and entity/action metadata; immutable history by application convention |
| payment_receipts | One per payment; unique receipt number and immutable issued snapshot |
| webhook_events | Unique provider event key, indexed payload hash, processing status/error/timestamps |

## Relationships

```mermaid
erDiagram
    roles ||--o{ users : assigns
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : defines
    users ||--o| member_profiles : has
    users ||--o{ memberships : holds
    membership_plans ||--o{ memberships : defines
    membership_plans ||--o{ plan_branches : available_at
    branches ||--o{ plan_branches : offers
    users ||--o| trainers : has
    branches ||--o{ classes : hosts
    trainers o|--o{ classes : leads
    classes ||--o{ class_bookings : books
    users ||--o{ class_bookings : reserves
    memberships ||--o{ guest_passes : issues
    memberships ||--o{ freeze_requests : requests
    users ||--o{ invoices : receives
    invoices o|--o{ payments : settles
    payments ||--o| payment_receipts : records
```

## Integrity and query design

- Foreign keys restrict destructive parent deletion; there are no blanket cascading deletes for membership, financial, attendance, or audit history. Uniqueness applies even to archived rows, preventing accidental reuse of historical identifiers.
- Named CHECK constraints enforce nonnegative money/allowances, positive duration/capacity, ordered dates, bounded coordinates, valid branch scope, notification channels, attendance methods, and lifecycle statuses.
- Foreign-key columns have indexes (or a covering unique/composite index). Composite indexes support member/status/expiry, branch/class schedule, class booking counts, trainer/member schedules, payment history, overdue invoices, pending freezes/guest passes, notification lists, and audit entity history.
- A class booking and class attendance record are unique per member/class. MySQL permits repeated NULL class IDs for branch-only attendance; check-in cooldown and duplicate branch visits are service-level policies, not this unique constraint.
- All mutable entities have UTC `created_at`/`updated_at`. Existing creation timestamps are preserved; new timestamps for legacy records default to migration time. `updated_at` is set on SQLAlchemy updates; raw SQL writers must maintain it explicitly. MySQL DATETIME returns naive UTC values; normalize at API/service boundaries. Receipts use `issued_at`; audit history uses `created_at`; association rows record creation time.
- `deleted_at` archives users, member profiles, branches, plans, classes, and trainers. Existing user/catalog repositories exclude archived rows. New-domain repositories must apply the same filter when implemented. Lifecycle statuses retain financial and operational history rather than deleting it. Archival is not a hard-delete/privacy-purge workflow.

## Compatibility and migration

Revision chain: `ec7fde5df5af` (baseline) -> `68f28508e264` (core schema) -> `91a2b3c4d5e6` (authentication/RBAC) -> `a4b5c6d7e8f9` (branch locations) -> `b5c6d7e8f9a0` (payment home branch).

The new revision renames `gym_classes` to `classes` and `bookings` to `class_bookings`, preserving IDs, rows, and references. Python imports `GymClass` and `Booking` remain valid; `ClassBooking` is an alias. Existing API URLs are unchanged. `User.role` remains the existing string API field but is now a foreign key to the unique role name; this release supports one role per account.

The migration seeds member/trainer/manager/finance/admin/super_admin role names and preserves every distinct legacy role without granting extra permissions. Member profiles and invoices are not invented for old records. Existing classes retain `trainer_name`; the new trainer FK is optional until staff data is reconciled.

Before any DDL, preflight rejects duplicate member/class records and legacy values that violate new checks. Resolve conflicts deliberately; the migration never silently deduplicates. MySQL DDL is nontransactional: stop writes, take a backup, run in a maintenance window outside local development, and investigate a partial DDL failure before retrying. Run migrations online so preflight can inspect data.

```powershell
# From root with virtual environment active:
python -m flask --app backend/manage.py db upgrade --directory backend/migrations
python backend/verify_infrastructure.py
```

Downgrade is for controlled rollback testing: it refuses new-domain records, branch-only attendance, populated new attributes, and new role metadata that would otherwise be lost. It restores legacy table names/indexes. Export/reconcile data explicitly instead of deleting records to force rollback. Disposable migration tests cover populated upgrades, downgrades/re-upgrades, duplicate preflight rejection, and rollback guards on SQLite and MySQL.

```powershell
# Use a local/disposable MySQL server; tests create/drop only uniquely named databases.
$env:MYSQL_TEST_ADMIN_URL = 'mysql+pymysql://root:root@127.0.0.1:3306/mysql'
python -m pytest backend -q -p no:cacheprovider
```

Without that variable, only the MySQL test variants are skipped. SQLite constraints and migration tests still run. Never point this test administrator connection at a production database server.

## Backend behavior and remaining feature work

Plan creation validates numeric limits on the backend before inserting; database checks are a second boundary. Existing membership booking limits/capacity and payment verification remain server-side. No business rules were moved to React.

This phase provides schema, not complete new-domain APIs. Permission assignment/enforcement, role/session security, plan access/freeze/guest allowance workflows, invoice issuance, trainer scheduling overlap checks, and concurrency-safe capacity enforcement remain service-layer work. Database status checks constrain allowed values but do not enforce transition authorization. Existing registration role-assignment and payment-ownership gaps remain tracked for the authentication/authorization brick.

Use `127.0.0.1:3306` in the backend database URI to match Compose's explicit IPv4 binding. On this Windows host, `localhost` reached a different listener and rejected the application account, while `127.0.0.1` reached the verified Docker MySQL instance.
