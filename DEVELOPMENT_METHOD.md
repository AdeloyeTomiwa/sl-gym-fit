# Development Method

## Git and scope gate

Before a significant change:

1. Run `git status --short` when Git metadata is available.
2. Identify pre-existing modified and untracked files before editing.
3. Define the smallest logical file set for the requested brick.
4. Do not overwrite, revert, stage or commit unrelated work.
5. After implementation, review the final diff and confirm every changed file belongs to the brick.

If the workspace is not a Git repository, record that limitation and maintain an explicit list of files changed during the brick. Do not initialize Git or create commits unless the user requests it.

## Mandatory working loop

Do not generate the entire application in one operation. Build incrementally and follow `WORKING_LOOP.md` exactly:

1. READ
2. INSPECT
3. PLAN
4. IMPLEMENT
5. RUN
6. TEST
7. FIX
8. VERIFY
9. DOCUMENT
10. UPDATE `PROJECT_STATUS.md`
11. CONTINUE

Testing and verification are separate mandatory steps. If either cannot be performed, record the blocker and do not claim completion.

## Bug workflow

For a reported defect, do not begin with a visible UI patch. Use this sequence:

1. Reproduce the failure with the same route, data, role and environment where possible.
2. Trace the request or state transition across frontend, API, service and persistence boundaries.
3. Identify and record the root cause and why existing checks allowed it.
4. Fix the root cause at the layer that owns the rule.
5. Add a regression test that fails for the original defect and passes after the fix.
6. Verify the focused test, relevant wider suite and observable behavior.

When the root cause is an architectural violation, restore the intended boundary carefully and preserve compatible behavior unless the defect requires changing it. Record migrations, compatibility effects and residual risks.

## Completion Gate

Never mark a brick complete without RUN, TEST and VERIFY evidence.
If tests cannot run, explicitly state the blocker and residual risk.

A page, button, endpoint or table proves only that one layer exists. Apply the integration matrix in `COMPLETION_STANDARD.md` before describing a feature as complete. Mark missing or unverified layers explicitly.

When commits are requested, make each commit represent one coherent behavior or documentation change. Do not combine unrelated cleanup, formatting or refactoring with feature work.

Before marking implementation complete, apply the debt gate in `TECHNICAL_DEBT.md`: confirm that the change does not duplicate a business rule, expand a known oversized module without an extraction plan, scatter persistence or HTTP calls, introduce fake production data, or leave core behavior as a TODO or placeholder.

When two implementation choices compete, record the material tradeoff and apply `DECISION_RULE.md` in order. Delivery speed or convenience never overrides payment verification, authorization, transactional consistency or database authority.

Follow `AUTONOMY_RULE.md`: proceed with reversible, in-scope engineering choices using the existing architecture and conventions. Ask only when missing input changes a material boundary or the action is irreversible; complete all independent inspection and preparation before asking.

## Reporting Standard Per Brick

- Scope: what changed in this brick
- Commands run: build/test/lint/migrations with outcomes
- Verification: observed behavior or test assertions
- Documentation updates: files changed
- Status update: exact PROJECT_STATUS.md delta
- Decision evidence: material tradeoffs and how the priority order was applied
- Completion evidence: frontend, backend, database, rules, validation, access, errors, tests, responsive UI and documentation, with non-applicable layers justified
