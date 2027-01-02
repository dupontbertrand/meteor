---
name: contributing
description: Use when maintaining or contributing to meteor/meteor — triaging and labelling issues (including legacy pre-3.0 issues), reviewing and verifying pull requests, reproducing bugs, fixing issues, preparing a PR branch, or drafting commits and PR descriptions.
---

# Contributing and Maintenance

Workflow for triaging issues, reviewing pull requests, reproducing and fixing bugs, and opening well-scoped PRs against `meteor/meteor`.

## First Move: Isolate in a Worktree

Whenever switching to another branch, commit, or PR to reproduce, review, or test, use a dedicated git worktree instead of checking out over the current working tree:

```bash
git fetch upstream pull/<N>/head
git worktree add --detach ../worktrees/pr-<N> FETCH_HEAD
# Or, to commit a fix:
git worktree add -b fix/<name> ../worktrees/<name> upstream/devel

# When done (never rm -rf — it leaves stale refs in .git/worktrees/):
git worktree remove --force ../worktrees/pr-<N>
```

Use that worktree's own `./meteor` binary so its `dev_bundle` and `.meteor/local` stay isolated from other Meteor versions.

## Triaging Issues and Labelling

Follow [LABELS.md](../../../LABELS.md). Every label uses a facet prefix; never add or rename a label directly in GitHub settings (update `.github/labels.yml` via PR instead).

| Item | Required labels | Notes |
|------|----------------|-------|
| Open issue | one `type:`, one or more `area:`, one `status:` | Search with quotes: `label:"status: needs-triage"` |
| Pull request | `type:` (`area:` is auto-added by `.github/labeler.yml`) | No `status:` on PRs except `status: done` when held after approval |
| Windows-specific | add `platform: windows` | Triggers Windows Selftest in CI Plan |
| Weak-dep / env var change | add `ci: full` | Plans every CI suite |
| Exploration / PoC | add `experimental` | Combines with any label |

**Never set `priority:`** — the Meteor Software team owns roadmap priority.

### Triage Flow

`needs-triage` → `needs-reproduction`, `needs-info`, or `confirmed` (or close as duplicate / not planned) → `in-discussion` (design open) or `ready` (clear fix) → `in-progress` → `done`.

### Checking Old and Legacy Issues

Issues opened before Meteor 3.0 shipped (before July 15, 2024, excluding feature requests) carry `legacy: needs-review`:

```
is:issue is:open label:"legacy: needs-review"
```

1. Reproduce against the latest `upstream/devel` (or current release branch) in a worktree.
2. If it **still reproduces on 3.x**: remove `legacy: needs-review`, add the matching `area:` label, and move `status:` forward (usually `status: confirmed`).
3. If it **only affects pre-3.0**: replace `legacy: needs-review` with `legacy: pre-3 only`, close as "not planned", and leave a short comment stating what was checked and the 3.x behavior or alternative.
4. If information or a minimal reproduction is missing: set `status: needs-reproduction` or `status: needs-info` and state exactly what is needed.

## Reviewing and Verifying Pull Requests

The bottleneck is getting open PRs through review to a clear decision. Prioritize PRs inside an active release milestone:

```
is:open is:pr milestone:"Release X.Y.Z"
```

When reviewing a PR:

1. **Check status and overlap**: Is it superseded by another PR? If so, link the replacement so maintainers can close it with a clear reason.
2. **Reproduce before approving**: In a detached worktree, reproduce the original bug on the base branch, then verify the fix on the PR head (and again after the author pushes a revision).
3. **Check scope**: Every changed line must serve the PR's stated goal. Flag unrelated refactors, style churn on untouched lines, or edits/deletions to existing tests.
4. **Check shipped parallel paths**: Verify the fix does not regress adjacent shipped configurations (see table below).
5. **Post concrete evidence**: State what you ran (commands, environment, pass/fail output, and any path you could not verify). Do not claim a configuration is safe without testing it.

### Parallel-Path Matrix

Only verify **currently shipped** configurations — do not expand scope to unmerged experiments:

| Axis | Why breakage hides |
|------|--------------------|
| SockJS ↔ uWebSockets | Session, DDP message handling, and sub lifecycle are shared |
| EJSON ↔ CBOR | Dispatch above the encoder is shared |
| Client minimongo (sync) ↔ Server minimongo (async) | Fixes on one side often need a parallel adjustment on the other |
| Cordova ↔ web | Different boot path, storage layer, and connectivity model |
| Modern config ↔ legacy config | Both shapes coexist across accounts, OAuth, and modular packages |

### Review Signal Phrases

Treat these maintainer comments as blocking issues to resolve before merge:
- **"Concern:"** — a risk that must be addressed.
- **"counterintuitive at first read"** — explain the design in code comments or the PR description.
- **"adds microtask overhead" / "walks the full subtree on every X"** — performance issue; measure before pushing back.

## Fixing Bugs and Opening PRs

### Branch Base and Commits

- Default base: **`devel`**. Never PR directly to `master`.
- Target a specific release branch (`release-X.Y.Z`) only when the PR's milestone explicitly targets it. Never target a generic minor line (`release-X.Y`).
- Resolve conflicts before requesting review.
- **One bug fix or feature per PR.** Split unrelated fixes into separate PRs.
- Commit title: max **80 characters**, scoped prefix (`fix(scope): ...`, `feat(scope): ...`, `docs: ...`, `refactor: ...`).
- Use `Fixes #<N>` when the PR resolves an issue. Note that GitHub only auto-closes issues from `devel`; fixes merged into `release-*` rely on the Status Done workflow to apply `status: done`.

> **Retargeting an open PR**: If `git rev-list --count upstream/<new-base>..origin/<head>` equals the PR's own commits and `git merge-tree --write-tree upstream/<new-base> origin/<head>` is clean, run `gh pr edit <N> --base <new-base>`. Otherwise rebase onto the new base, change the base first, then push. Changing base does not rerun CI and dismisses existing approvals — check `reviewDecision` first and re-request reviewers afterwards.

### Scope Discipline

- Keep the diff minimal: prefer existing stdlib/platform APIs and already-installed dependencies over adding a new `Npm.depends` or abstraction.
- **Do not modify or remove existing tests** to make a change pass — add new tests for the new behavior. If an existing test is genuinely obsolete, call it out in the PR description.
- Modernize JS style (`const`/`let` over `var`, `this` over `var self = this`) on **new code and lines you already modify**, never on untouched legacy lines.

### Async Discipline (Meteor 3)

Contain `async` at the lowest possible level to avoid propagating microtask overhead up the call stack:

```js
// Prefer: contain async with .then()
this._callStopCallbacks().then(() => {
  this._session = null;
  this._documents = new Map();
});

// Avoid: turning every caller up the stack async just to await one call
```

When you only want to handle rejection of the source promise (without swallowing errors thrown by the success handler), use the two-argument form:

```js
promise.then(onFulfilled, onRejection);
```

### Verification and Pre-Flight Checklist

Load [testing](../testing/SKILL.md) (plus [self-testing](../self-testing/SKILL.md), [package-testing](../package-testing/SKILL.md), or [e2e-testing](../e2e-testing/SKILL.md) as needed) and [conventions](../conventions/SKILL.md) for repo-specific test commands and package structure.

Before opening a PR or marking it ready for review:

- [ ] Diff reviewed locally — every line is justified by the PR's stated goal
- [ ] Existing tests untouched; new tests cover the bug/feature
- [ ] Shipped parallel paths checked (or explicitly noted if untested)
- [ ] Async changes contained — no unnecessary `async` cascade
- [ ] Modern JS style on new/modified lines only; no churn on untouched lines
- [ ] Branch targets the right base (`devel` or specific `release-X.Y.Z`) with no conflicts
- [ ] Labels set per [LABELS.md](../../../LABELS.md) (`type:` + `area:`, never `priority:`)
- [ ] PR description explains the **why**, reproduction steps, and exact tests run
