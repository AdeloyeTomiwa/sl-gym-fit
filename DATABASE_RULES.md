# Database rules

SL Gym&Fit treats MySQL as the source of truth for persisted business data. React may display estimates and collect identifiers selected by a user, but Flask validates every identifier and recalculates every authoritative decision from stored records.

## Ownership boundaries

| Data or decision | Authoritative source | Enforcement |
| --- | --- | --- |
| Membership price and joining fee | `membership_plans` | Payment initialization loads the selected plan and calculates `amount_kobo` on the server. Client amount fields are ignored. |
| User identity | Authenticated database-backed session | Protected handlers derive the actor from the validated JWT/session. A submitted user ID cannot replace the authenticated actor. |
| Branch identity and access | `branches`, plan-branch relationships, member profile and managed branch assignment | Services load the branch and verify plan, member and administrator scope before writing. |
| Payment reference | Paystack initialization response | Flask persists the gateway response. React only returns an existing reference for server-side verification. |
| Membership status and dates | `memberships`, payments, plans and approved freezes | Backend services synchronize expiry, activation, suspension and freeze adjustments. |
| Booking, attendance and guest eligibility | Membership, plan, branch, class, booking and attendance records | Backend services enforce capacity, duplicates, access, hours, cooldown and entitlement rules. |

## Application rules

- Prices, fees, branch IDs, user IDs and payment references must not be embedded as production constants.
- Request identifiers are untrusted lookup inputs. The backend must confirm existence, ownership, role and branch scope.
- React calculations are presentation estimates only. Payment, access, status, entitlement, capacity and expiry decisions belong to backend services.
- Secrets belong in ignored local environment files or the production secret manager. They must not be committed, returned by APIs, written to audit metadata or placed in frontend environment variables.
- Seed and test fixtures may contain deterministic IDs and prices because they create isolated records. Production code must use the records returned by repositories and services.
- Database changes use SQLAlchemy models and Alembic migrations. Administrative data changes use authenticated services or phpMyAdmin according to `SUBMISSION.md`; application code must not assume a row has a particular numeric ID.

## Review checklist

For each new workflow, verify that:

1. the authenticated actor is derived on the backend;
2. submitted IDs are resolved and authorized;
3. money and business status are calculated from current database records;
4. generated references come from the responsible backend or provider;
5. writes are committed atomically where related records must agree;
6. responses omit credentials and private provider data;
7. tests attempt to spoof important client fields and confirm the stored result remains authoritative.
