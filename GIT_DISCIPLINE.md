# Git discipline

This project uses small, reviewable bricks. Source control should preserve that structure.

## Before changing code

1. Inspect the relevant requirements and existing implementation.
2. Run `git status --short` if the workspace is a Git repository.
3. Separate pre-existing changes from the files required for the current brick.
4. Write a short implementation and verification plan.

Never discard or overwrite an existing modification merely because it overlaps a nearby file. Read it, preserve it and change only the lines needed for the current requirement.

## While implementing

- Keep the changed-file set as small as practical.
- Avoid opportunistic renames, formatting passes, dependency upgrades or refactors.
- Preserve existing behavior unless the requirement or a verified defect justifies changing it.
- Add focused tests for meaningful behavior changes.
- Keep generated files and secrets out of source control according to `.gitignore`.

## Review before completion

When Git is available, use:

```powershell
git status --short
git diff --check
git diff --stat
git diff
```

Confirm that every changed file belongs to the brick, tests cover the meaningful behavior, and documentation/status records match the verified outcome.

## Commits

Create commits only when requested or when the established repository workflow calls for them. Each commit should represent one coherent change and should pass the checks relevant to that change. Stage explicit paths instead of using broad staging when unrelated work exists.

Example:

```powershell
git add backend/app/modules/attendance frontend/src/pages/admin/attendance-page.tsx PROJECT_STATUS.md
git diff --cached --check
git diff --cached --stat
git commit -m "Fix attendance loading and branch filtering"
```

Do not mix a feature, unrelated cleanup and broad formatting in one commit.

## Current workspace state

As verified on 2026-09-29, this workspace is not currently a Git repository. Until Git is explicitly initialized, each milestone must list its touched files and verification evidence in `PROJECT_STATUS.md`. Git history, status and diff review cannot be claimed during this period.
