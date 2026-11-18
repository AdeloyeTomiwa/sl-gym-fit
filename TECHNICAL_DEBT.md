# Technical debt policy and register

The project does not trade away core correctness for apparent progress. A feature is complete only when its real workflow, backend rules, persistence and user states are implemented and verified.

## Required boundaries

- React components render state and coordinate interaction. Network traffic goes through the shared HTTP client or a focused feature service/hook.
- Flask routes validate and translate HTTP requests. Business decisions belong in services.
- Repositories own reusable persistence queries. Raw SQL is limited to justified infrastructure or reporting cases and must not be copied across handlers.
- MySQL is the source of persisted prices, branch relationships, memberships, payment state and other business data.
- Real APIs replace demonstration fixtures when available. Tests may use explicit fixtures and provider fakes in isolated test configuration.

## Completion gate

Before calling a brick complete, check:

1. Is a business rule implemented in one authoritative backend location?
2. Did any route, component or model become responsible for unrelated workflows?
3. Are new database operations concentrated in a repository or cohesive service?
4. Do frontend requests use the shared HTTP client rather than direct component-level `fetch` calls?
5. Does the production UI use real API data where a real endpoint exists?
6. Are all core paths implemented without TODOs, no-op handlers or placeholder success states?
7. Are temporary elements named, limited, documented and assigned a replacement milestone?

If a change fails a check, either correct it in the same brick or record a bounded debt item below with a trigger for removal. Do not describe the affected capability as fully complete.

## Current audit — 2026-09-29

### Removed in this audit

- Removed the unused `fetchMock('/overview')` frontend path and the hardcoded platform overview dataset. The administration dashboard already uses the real `/api/v1/reports/overview` API, so retaining a fake production-shaped alternative created drift risk.
- Retained only the shared TypeScript data types used by presentation components. Tests remain free to define isolated fixtures in test files.

### Active debt

| Area | Evidence | Risk | Replacement trigger |
| --- | --- | --- | --- |
| Main Flask API module | `backend/app/api/v1.py` is approximately 840 lines and still contains many unrelated resource routes; some newer domains already use their own route modules | Future changes can increase coupling and merge risk | When next modifying a legacy domain in this file, extract that complete domain's routes into `backend/app/modules/<domain>/routes.py`, preserving URLs and tests; do not add another unrelated route block to the main module |
| Member account page | `frontend/src/pages/member/account-page.tsx` is approximately 725 lines and contains member and staff account/dashboard presentation responsibilities | UI changes are harder to review and reuse | Before adding another account/dashboard section, extract the affected panel and its data behavior into a focused feature component or hook with existing tests retained |
| Central model module | `backend/app/models.py` is approximately 541 lines while newer domains have module folders | Model ownership is less obvious and migrations/imports make a wholesale move risky | Move models only as part of a domain change that requires them, retaining compatibility imports and migration metadata; do not perform a broad cosmetic relocation |

These items are documented constraints, not completed refactors. They should be reduced incrementally alongside related verified work rather than through an unrelated large rewrite.

## Allowed temporary scaffolding

Temporary scaffolding is acceptable only when documentation records:

- the user-visible limitation;
- why the real dependency is unavailable;
- the environments where scaffolding is enabled;
- the test that prevents it from leaking into production behavior;
- the milestone or trigger that removes it.

The Paystack mock adapter is allowed only in configured development/test operation. Production configuration rejects mock payment mode. Development seed records are explicitly synthetic, production-blocked and documented in `DEVELOPMENT_SEED.md`.
