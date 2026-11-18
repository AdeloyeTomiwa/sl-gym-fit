# Guest Passes

Phase 15 implements membership-plan-controlled guest access.

## Member workflow

- `GET /api/v1/guest-passes/me` returns the signed-in member's monthly allowance, number created, remaining entitlement and pass history.
- `POST /api/v1/guest-passes` creates a pass for a guest name, optional phone number, eligible branch and visit date.

The backend requires an active, non-frozen membership. The monthly limit comes from `membership_plans.guest_passes_per_month`; a locked membership row prevents concurrent requests from exceeding it. Selected-branch plans can issue passes only for configured plan branches. A pass cannot start in the past or expire after the membership. MySQL stores the SHA-256 lookup hash and an encrypted copy of the entry token so the owning member can reopen the pass later. Encryption derives from the server secret and the plaintext token is never stored.

## Staff workflow

- `GET /api/v1/admin/guest-passes` provides super-admin visibility across branches or an optional selected branch. Branch managers see only their assigned branch.
- `POST /api/v1/admin/guest-passes/use` validates an entry token against the requested branch, validity window and current status, then records it as used.

Expired issued passes are changed to `expired` when read or presented. Used, expired, revoked, unknown and wrong-branch passes cannot be accepted again.
