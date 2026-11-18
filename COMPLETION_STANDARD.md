# Feature completion standard

A visible page, clickable button, API route or database table proves that one layer exists. It does not prove that the user journey works or that the feature is complete.

## Integrated acceptance gate

An end-to-end feature is complete only when every applicable row has implementation and verification evidence.

| Layer | Required evidence |
| --- | --- |
| Frontend | The real user journey calls the real API and shows authoritative data without production fixtures or placeholder success. |
| Backend | Versioned handlers validate requests, invoke cohesive services and return consistent status/error contracts. |
| Database | Persisted state uses the intended MySQL model, constraints, relationships, indexes and reviewed migration where schema changed. |
| Business logic | Authoritative rules are centralized on the backend and cover success, rejection, duplicates and relevant state transitions. |
| Validation | Client feedback is useful, while server validation remains authoritative for fields, identifiers and cross-record rules. |
| Authentication and authorization | Identity, ownership, role and branch scope are enforced on the backend; frontend guards provide navigation only. |
| Error handling | Loading, success, empty, validation, retryable failure and safe unexpected-failure behavior are present where applicable. |
| Tests | Meaningful service/API/component or journey tests prove business rules and important failures rather than render-only existence. |
| Responsive UI | The workflow is intentionally usable on mobile, tablet and desktop, including forms, tables, dialogs and actions. |
| Documentation | API/rules/setup or operator guidance and `PROJECT_STATUS.md` accurately record scope, evidence and limitations. |

## Applicability

Not every screen creates database records or requires authentication. A public FAQ page, for example, may have no database or authorization layer. Mark a layer **not applicable** only when the feature genuinely does not cross that boundary, and state why. Do not use “not applicable” to hide missing persistence, business rules or access control in an interactive workflow.

External dependencies also affect acceptance. A Paystack workflow with mocked tests can be implementation-complete for automated coverage while live gateway/webhook acceptance remains explicitly pending. It cannot be described as fully production-verified until that boundary is tested in the intended environment.

## Completion levels

Use these terms in status reporting:

- **Scaffolded** — structure or placeholder exists; real integration is absent.
- **Implemented** — applicable layers are coded, but required verification remains incomplete.
- **Verified brick** — the bounded behavior has current run/test/verification evidence and documented limitations.
- **Feature complete** — the full user journey passes every applicable layer in the acceptance gate.
- **Production verified** — feature-complete behavior is additionally verified with production-equivalent infrastructure and required external providers.

Do not convert a verified brick into a feature-complete claim when broader acceptance remains pending.

## Required negative evidence

Positive success alone is insufficient. Where relevant, verify:

- invalid and missing fields;
- unauthenticated and unauthorized access;
- ownership and branch isolation;
- duplicate submission or idempotent retry;
- stale, suspended, expired or conflicting state;
- unavailable database/provider/network behavior;
- empty collections and no-result filters;
- mobile layout and keyboard/touch interaction.

## Status record

For each feature milestone, record:

1. the user journey and intended outcome;
2. applicable layers and evidence;
3. commands and observed results;
4. migrations and live integration status;
5. unverified layers or external acceptance still pending;
6. the honest completion level.

`PROJECT_STATUS.md` intentionally describes its main inventory as bounded slices rather than full PRD acceptance. Preserve that distinction until the integration gate is satisfied.

Overall project completion additionally requires every journey in `FINAL_ACCEPTANCE.md` to pass in the intended environment.
