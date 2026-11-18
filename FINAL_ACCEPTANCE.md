# Final acceptance flows

This is the project-level release gate. Automated API/component evidence is valuable, but it does not replace a real browser journey or a Paystack test-mode transaction where those boundaries are part of the flow.

## Current verdict — 2026-09-29

**The project is not yet finally accepted.** All six journeys have substantial automated coverage, and the complete current backend and frontend suites pass. Real-browser execution of the complete journeys and a fresh Paystack test-mode checkout/webhook remain pending. The admin journey also needs one browser traversal across every listed workspace.

Current verification:

- backend: 120 passed, 4 optional variants skipped;
- frontend: 44 passed across 13 files;
- automated payments use deterministic mock/provider responses and server-side verification logic;
- local MySQL/Redis readiness and schema checks were verified in the preceding infrastructure milestone;
- browser automation remains unavailable in the current environment.

## Acceptance status

| Journey | Automated evidence | Current level | Remaining final acceptance |
| --- | --- | --- | --- |
| New member | HTTP tests cover registration, profile/branch validation, server-priced initialization, verification, activation, receipt and member dashboard; pending payment does not activate membership | Verified brick | Complete the exact journey in a real browser with a fresh Paystack test-mode payment and confirm callback/webhook plus dashboard state |
| Existing member | HTTP tests cover login, membership/expiry data, renewal pricing without joining fee, verification and persisted membership history/extension | Verified brick | Complete renewal in a real browser with Paystack test mode and confirm the displayed expiry/history after return |
| Class | Service/API tests cover schedule visibility, membership eligibility, branch access, capacity, duplicate rejection, confirmation, cancellation/waitlist and class check-in endpoints | Verified brick | Complete view/select/book/attend as one browser journey against MySQL and confirm capacity changes in member/admin views |
| Gym check-in | HTTP/service tests cover active membership, suspension, branch access, opening hours, duplicate/open visit, cooldown, persisted attendance and checkout | Verified brick | Perform member and administrator views in a browser against the live local MySQL dataset |
| Freeze | HTTP tests cover plan entitlement, date validation, member request, super-admin review, approval, access restriction, expiry adjustment and audit history | Verified brick | Exercise approve and reject paths from member/admin browser screens and visually confirm updated membership dates/status |
| Admin | API/component tests cover login/RBAC, live dashboard, users, plans, branches, classes, attendance, payments, reports and audit logs | Implemented with verified bricks | Perform one authorized browser traversal of every listed workspace, verify representative create/update operations and confirm responsive behavior |

## Required execution scripts

Record the email/reference identifiers used without recording passwords, card details or secrets.

### New member

1. Open the public site as a signed-out visitor.
2. Select an active branch and database-backed plan.
3. Register a new member and complete member information.
4. Confirm the review amount matches the database plan price and fee.
5. Complete Paystack test checkout.
6. Confirm Flask verifies the reference and activates exactly one membership.
7. Log in again and confirm the member dashboard shows the correct plan, branch, dates and paid transaction.
8. Confirm a failed, abandoned or pending transaction does not activate membership.

### Existing member

1. Log in and open membership details.
2. Record the current expiry and history.
3. Start renewal and confirm the server-calculated amount.
4. Complete Paystack test checkout and server verification.
5. Confirm exactly one renewal record exists and the membership period/history is extended correctly.
6. Retry the callback/reference and confirm idempotency.

### Class

1. Log in as an active member and open the class schedule.
2. Select an eligible future class and book it.
3. Confirm capacity and weekly-limit rules run on the backend.
4. Confirm duplicate/over-capacity/inactive-member attempts are rejected.
5. Confirm the booking in member and administrator views.
6. Record class attendance through the authorized staff workflow.

### Gym check-in

1. Log in as an active member and select a permitted branch.
2. Check in and confirm membership, suspension, branch, hours and cooldown rules are evaluated by Flask.
3. Confirm one attendance row is persisted and appears in member/admin history.
4. Confirm a second open check-in is rejected.

### Freeze

1. Submit a valid member freeze request and confirm arbitrary status/date adjustment cannot be submitted.
2. Review it as an authorized administrator.
3. Verify both approval and rejection behavior.
4. For approval, confirm the backend-calculated inclusive duration extends expiry exactly once.
5. Confirm request/review actors, decision, timestamps and resulting expiry appear in audit history.

### Admin

1. Log in with an authorized administrator account.
2. Confirm live dashboard metrics match database records.
3. Traverse and exercise members, plans, branches, classes, attendance, payments, reports and audit logs.
4. Confirm each route enforces the correct role/branch scope through direct URL and API access.
5. Confirm representative loading, empty, validation, success and failure states.
6. Repeat critical screens at mobile, tablet and desktop widths.

## Final sign-off evidence

Project completion requires:

- dated browser evidence for all six journeys;
- a Paystack test-mode reference showing successful initialization and server verification;
- webhook/callback idempotency evidence without duplicated activation or invoices;
- MySQL records and migration head verified after the journeys;
- responsive acceptance at the documented viewport widths;
- current full backend/frontend suites, builds, lint and formatting;
- unresolved limitations recorded in `PROJECT_STATUS.md`;
- final phpMyAdmin export and packaging performed only after functional acceptance.
