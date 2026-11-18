# Mandatory working loop

Every brick follows this exact sequence:

```text
READ
↓
INSPECT
↓
PLAN
↓
IMPLEMENT
↓
RUN
↓
TEST
↓
FIX
↓
VERIFY
↓
DOCUMENT
↓
UPDATE PROJECT_STATUS.md
↓
CONTINUE
```

## READ

Read `BOOTCAMP_ALIGNMENT.md`, `ARCHITECTURE_ESSENTIALS.md`, the relevant PRD section and the workflow policies that apply to the brick. Read nearby documentation before changing behavior or contracts.

## INSPECT

Inspect the existing implementation, tests, configuration, data boundaries and Git status when available. Identify existing user work, architecture ownership and current behavior before editing.

## PLAN

Define the bounded outcome, files/layers involved, risks, applicable completion criteria and checks to run. Resolve reversible details autonomously and ask only for material decisions under `AUTONOMY_RULE.md`.

## IMPLEMENT

Make the smallest cohesive change that satisfies the requirement. Preserve unrelated functionality, backend authority, security boundaries and established API contracts.

## RUN

Execute the changed artifact in its relevant form: start or exercise the application, render the configuration, apply a migration to an appropriate database, build the frontend, or run an executable documentation/content check. Merely saving files is not RUN evidence.

## TEST

Run meaningful automated tests appropriate to the change. Runtime behavior requires business-rule, API, component or journey coverage. Documentation/policy bricks still require an executable structure, link or consistency test. TEST is never skipped.

## FIX

Correct failures and rerun affected steps. When no failure occurs, record that no corrective edit was required. Do not suppress or reinterpret a failing check as success.

## VERIFY

Independently confirm the requested outcome, not only the implementation detail. Use live HTTP/database/browser evidence where applicable, inspect generated output and confirm important negative behavior. Verification is distinct from tests and is never skipped.

## DOCUMENT

Update contracts, setup/operator instructions and limitations affected by the change. Documentation must describe observed behavior and honest completion level.

## UPDATE PROJECT_STATUS.md

Record current phase, brick, evidence, migrations, integration state, limitations, changed-file inventory and completion level. Do this before claiming completion.

## CONTINUE

Move to the next authorized brick or return the completed result. Do not stop at a plan, partial scaffold or unverified implementation.

## Blocked steps

If RUN, TEST or VERIFY cannot be completed, record the attempted command, exact blocker and residual risk. The brick remains incomplete. Time pressure is not evidence and does not permit skipping a step.
