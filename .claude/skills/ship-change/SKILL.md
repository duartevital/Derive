---
name: ship-change
description: The only allowed way to get work into the repository - feature branch, user approval, commit, push, pull request against main. Use when an implementation or plan change is finished and ready for review, or when the user says to commit, push or open a PR.
---

# Ship a change

Two hard rules: nothing is committed without the user's approval, and nothing reaches `main` except through a pull request.

## Steps

1. **Branch before editing.** If on `main`, create a branch first: `feat/…`, `fix/…`, `chore/…` or `plan/…`. One branch, one purpose.
2. **Do the work.** Keep the diff small. If the plan changed, update `Plan/` in the same branch (see `update-plan`). Tick the boxes this change completes in the active `Plan/milestones/milestone-N.md`, mark any decisions it settles, and log the usage of any model run.
3. **Verify.** Run whatever checks exist (build, type check, tests). Report the real result, including failures.
4. **Present and stop.** Show the user:
   - what changed and why, in a few lines
   - the files touched (`git status`, `git diff --stat`)
   - verification results
   - any plan files updated

   Then wait. Do not commit.
5. **After explicit approval,** commit on the branch with a short message saying what and why. Stage specific files; never commit `.env`, secrets or raw scratch output.
6. **Push the branch and open a PR against `main`** with `gh pr create`. The description says what changed, how it was checked, and which milestone it belongs to.
7. **Stop again.** The user reviews and merges. Do not merge, and do not delete the branch until it is merged.

## Never

- `git commit` or `git push` on `main`.
- `git push --force` to a shared branch, `--no-verify`, or amending commits that are already pushed.
- Treating an earlier approval as covering a later change.
- Merging your own PR.
