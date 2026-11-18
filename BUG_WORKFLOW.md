# Bug investigation and correction

Bug fixes follow an evidence chain. A message disappearing or a page rendering once does not prove the defect is resolved.

## 1. Reproduce

Capture the smallest reliable reproduction:

- route or API endpoint
- user role and relevant record state
- input and action sequence
- expected result and actual result
- HTTP status, safe response details and relevant server logs
- environment differences such as MySQL, Redis, browser or Paystack mode

Protect credentials and personal data when recording evidence.

## 2. Trace

Follow the failing operation through its real boundaries:

```text
browser event
→ frontend state and request
→ Flask route and validation
→ authorization and service rule
→ repository/database or external provider
→ response and rendered state
```

Inspect data at the boundary where it changes. Avoid guessing from the final error message alone.

## 3. Identify the root cause

State which assumption or invariant failed, where it failed and why current validation or tests did not catch it. Distinguish the root cause from secondary symptoms.

Examples:

- repeated React requests caused by an unstable effect dependency
- an API query string rejected because schema coercion happened after type validation
- stale Flask routes because the running process was not restarted
- business logic in a route or frontend that belongs in a backend service

## 4. Fix the owning layer

Correct the component that owns the behavior:

- presentation and interaction in React components/hooks
- request validation and HTTP translation at the Flask boundary
- business rules in services
- persistence in repositories/models and migrations
- provider-specific behavior in an adapter

Keep routes thin, services cohesive and repositories focused. If the existing design violates these boundaries, move only the affected logic and preserve the external contract where practical.

## 5. Add a regression test

The test must model the original trigger and assert the intended business behavior. Prefer the lowest layer that proves the root cause, plus an API or component test when boundary behavior also matters.

A render-only test is insufficient for request loops, authorization, payment, membership, attendance, booking or persistence defects.

## 6. Verify

Run:

1. the new focused regression test;
2. the relevant feature suite;
3. broader build, lint or test checks justified by the affected boundary;
4. the original reproduction against the running application when feasible.

Restart stale development processes when the fix changes loaded backend configuration or route registration. Report the commands, results and limitations in `PROJECT_STATUS.md`.

## Resolution record

A resolved bug entry should state:

- reproduction evidence;
- root cause;
- affected layer and fix;
- regression test;
- live or observable verification;
- migrations, compatibility effects or remaining limitations.

If reproduction is impossible, record that limitation and avoid claiming a confirmed root cause.
