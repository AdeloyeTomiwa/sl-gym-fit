# Engineering autonomy rule

Proceed when a choice is reversible, stays within the requested scope and follows established project conventions. Do not interrupt implementation for routine preferences that can be decided from the repository and existing requirements.

## Decide without asking

Use engineering judgment for routine choices such as:

- names and locations for focused modules, components and tests;
- small refactors required to keep the touched code maintainable;
- validation messages and ordinary loading, empty and retry states;
- which focused tests, linters and builds apply to the change;
- documentation updates and `PROJECT_STATUS.md` evidence;
- restarting local development processes after configuration or route changes;
- reversible fixes that preserve public API, schema, security and payment behavior.

When several routine options are valid, follow `DECISION_RULE.md`, existing patterns and the narrowest maintainable scope. Record a material assumption in the milestone instead of asking for approval.

## Ask only for material decisions

Ask the user when available evidence cannot safely determine a choice that materially changes:

- application architecture or a public integration contract;
- database structure, destructive migration behavior or retention policy;
- authentication, authorization, secret handling or another security boundary;
- payment amount, provider mode, refunds, activation or settlement behavior;
- legal, privacy, consent or regulatory behavior;
- a major user journey, visual direction or product policy;
- recurring infrastructure cost or paid-service commitment;
- deployment target, domain, region, availability strategy or cutover;
- irreversible deletion, overwrite, publication or external delivery.

A question should identify the concrete decision, options and practical consequence. Ask once and keep it concise.

## Before asking

Complete all work that does not depend on the answer:

1. inspect current requirements and implementation;
2. reproduce or gather evidence where relevant;
3. prepare the safest viable options;
4. implement and test independent portions;
5. state the exact remaining decision and why it is material.

Do not ask the user to choose routine library details, file placement or naming when repository conventions already answer them.

## Assumptions and reversibility

For a reversible decision, choose the option that best satisfies correctness, security and maintainability. Keep the change localized so it can be adjusted later. Document assumptions that affect observable behavior.

If new evidence invalidates an assumption, correct it through the bug workflow and add regression coverage where behavior changed.

## Actions requiring explicit authorization

Even when the technical choice is clear, do not silently perform an external or destructive action that the user has not authorized, such as deleting production data, issuing a refund, deploying to production, publishing a release, sending email to third parties or delivering the submission archive. Prepare the reviewable result first, then request the required final authorization.
