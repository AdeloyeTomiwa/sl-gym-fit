# Repository audit and implementation plan

Audited 2026-09-29 against `PRD.md`, `ARCHITECTURE.md`, `ARCHITECTURE_ESSENTIALS.md`, the implementation standards and the bootcamp scope amendment.

## Current state

The active product is a React 19 + Vite + TypeScript frontend in `frontend/` and a Flask modular-monolith API in `backend/`, using SQLAlchemy/Alembic, MySQL and Redis. After the first brick, the active Flask route map contains 104 `/api/v1` method/path combinations across all requested resource prefixes. SQLAlchemy exposes 26 tables at migration head `f9a0b1c2d3e4`. The frontend exposes 37 route patterns covering public, member, trainer and administrator journeys.

`apps/web/` is a legacy Next.js reference tree. It is outside the active runtime and must not be extended or presented as the submitted application.

## Completed work

- Public branch/plan/class/trainer discovery and responsive layouts
- Registration, login/logout, password reset architecture, sessions and backend RBAC
- MySQL schema, Alembic migrations, development seed data and phpMyAdmin workflow
- Data-driven branches and membership plans
- Server-priced Paystack initialization, verification, webhooks, idempotency, invoices and activation
- Member dashboard, membership renewal/change/freeze, class booking and attendance
- Trainer/PT, guest passes, notifications/background jobs and audit logging
- Admin operations, finance/refunds, reports, security hardening and production container artifacts
- Backend, frontend and acceptance-oriented automated suites

Detailed evidence and limitations remain in `PROJECT_STATUS.md` and `FINAL_ACCEPTANCE.md`.

## Documentation-to-repository differences

- The bootcamp amendment replaces optional libraries from the original architecture with React hooks, native fetch and plain validation. The active frontend follows the amendment.
- The original architecture proposes a modular monolith. Auth, trainers, personal training and guest passes have real domain modules, while several generated domain folders remain placeholders and many legacy routes still live in the large `backend/app/api/v1.py` file. This is active technical debt, not a completed modularization.
- The PRD's full administrator member management is incomplete. Before this audit, `/members` displayed only the few recent members embedded in the overview report.
- Promotions, advanced permission administration, phone/email verification, training packages, recurring class scheduling and advanced external messaging remain deferred or incomplete under `BOOTCAMP_ALIGNMENT.md`.
- Real-browser final acceptance, a fresh Paystack test-mode checkout/webhook and production cloud provisioning remain pending external/runtime acceptance.
- Git metadata is absent. Initialization/history remains pending and cannot be claimed.

## Missing foundation

1. Git repository/history is absent. Existing rules require explicit authorization before initialization or commits.
2. Real-browser responsive and final-journey evidence is incomplete.
3. Production monitoring destinations, cloud resources, DNS/TLS and managed secrets require deployment inputs.
4. Placeholder domain modules must be replaced incrementally when their legacy domain is next changed; a broad rewrite is prohibited.

## First brick

**Administrator member directory - verified brick.** A real paginated/searchable member API and responsive directory/detail UI now provide super-admin access and forced branch-manager scope. This was the first incomplete core bootcamp journey after the already verified registration/membership foundation.

This brick intentionally covers read/list/detail only. Member creation, profile editing, renewal actions and suspension controls are separate bricks so access, audit and business rules can be verified independently.

## Next bricks

1. Member administration mutations: trusted staff creation/profile editing with audit coverage.
2. Member access actions: suspend/reactivate and branch assignment surfaced through the directory.
3. Member renewal/freeze/payment/attendance drill-down actions using existing authoritative services.
4. Incremental extraction of the next touched legacy domain from `api/v1.py` into its real module.
5. Execute the browser and Paystack scripts in `FINAL_ACCEPTANCE.md`.
6. Production deployment inputs, monitoring and final phpMyAdmin export/package after acceptance.

## Potential blockers

- Git history cannot be reviewed until a repository is explicitly initialized.
- Real Paystack acceptance requires a valid test-mode dashboard/account and public HTTPS webhook for webhook delivery.
- Browser automation availability has been inconsistent; manual browser evidence may be required.
- Cloud costs and deployment choices require the ownerâ€™s target account, region, domain and budget decisions.
- Schema-affecting later bricks require reviewed migrations and live MySQL round trips.
