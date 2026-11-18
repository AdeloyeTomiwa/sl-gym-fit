# Implementation decision rule

When valid implementation choices compete, evaluate them in this order:

1. **Correctness** — Does the behavior implement the real business rule and preserve valid state?
2. **Security** — Does it protect identity, authorization, secrets, payments and private data?
3. **Maintainability** — Is ownership clear, logic centralized and the change understandable?
4. **Scalability** — Can the design handle more branches, members, records and workers without an architectural rewrite?
5. **Testability** — Can important rules and failures be reproduced and verified deterministically?
6. **User experience** — Is the workflow clear, responsive, accessible and honest about its state?
7. **Performance** — Is it efficient for measured workloads without weakening higher priorities?
8. **Developer experience** — Is local development and routine maintenance convenient?

The order is a decision rule, not permission to ignore lower priorities. Choose the option that satisfies all practical requirements; use the ordering when a real tradeoff remains.

## Non-negotiable payment and data rules

- React never declares a payment successful or activates a membership.
- Flask verifies the Paystack reference server-side and persists the provider result idempotently.
- Prices, joining fees, membership status, branch access and entitlements come from MySQL and backend rules.
- Related financial and membership writes must remain transactionally consistent.
- Duplicate callbacks, webhooks and retries must not duplicate invoices, payments or activation.
- Authorization and ownership checks run on the backend even when the frontend hides an action.
- Secrets never enter React, API responses, audit metadata or committed files.

No deadline, faster checkout, simpler UI, lower query count or easier local setup justifies weakening these controls.

## Applying the rule

### Example: payment confirmation

A redirect-only activation is faster to build, but it loses to server-side verification on correctness and security. The server-verified flow is required even when it adds an API round trip.

### Example: membership status

Calculating expiry only in React may feel responsive, but it can disagree with freezes, payments or suspension records. Backend-calculated status wins on correctness and data integrity; React displays the returned result.

### Example: caching

Caching a public branch catalogue may improve measured performance. Caching authorization or payment state without safe invalidation can return incorrect results, so correctness wins and those responses remain uncached or carefully bounded.

### Example: database queries

A hand-written query can be appropriate for measured reporting needs, but it belongs in a focused repository, must remain parameterized and requires tests. Convenience does not justify SQL copied through route handlers.

## Decision record

For a material tradeoff, record:

- options considered;
- the higher-priority concern that decided the choice;
- tests or evidence supporting it;
- remaining limitation, if any.

Routine choices need no formal record. Payment, authorization, destructive data changes, migrations and changes to source-of-truth calculations always require explicit verification evidence in `PROJECT_STATUS.md`.
