---
name: close-session
description: Close out the current session's work: commit or stash outstanding changes, release the git worktrees used by this session, and check out main again. Use when the user says "close the session", "wrap up", "release worktrees", "checkout main", or asks to finish the current work and return to the main branch.
disable-model-invocation: true
argument-hint: "[--keep-worktrees] [--discard]"
---

# Close Session

Finish the current session cleanly: settle outstanding work, release the git
worktrees this session used, and return to `main`.

This skill is destructive at steps 2 and 3. Never skip the confirmations.

## 1. Inventory (read-only)

Run and keep the output:

```bash
git status --short --branch
git worktree list --porcelain
git branch --show-current
git stash list
```

From `git worktree list --porcelain`:

- The **first** entry is the main worktree. Record its path; it is the checkout
  target at the end.
- Every other entry is a linked worktree. Only worktrees used by this session
  may be released. A worktree counts as "used by this session" when the
  session's working directory is inside it, or it was created under
  `~/.commandcode/worktrees/<repo>/`, or the user names it.
- If it is unclear which worktrees belong to this session, list them and ask
  before removing anything.

## 2. Close the current work

If `git status` is clean, continue.

If there are changes:

1. Summarize them briefly (files + one line each).
2. Ask the user to choose: **commit**, **stash**, or **discard**.
   - Never discard without an explicit "discard" confirmation.
   - `--discard` in the arguments is not enough on its own; confirm the file
     list once.
3. If **commit**:

   ```bash
   git add -A
   git commit -F - <<'MSG'
   <concise message describing the work>

   Co-authored-by: CommandCodeBot <noreply@commandcode.ai>
   MSG
   ```

4. If **stash**: `git stash push -u -m "close-session: <date> <summary>"`.
5. Push only when the user asks or the branch already has an upstream and the
   user confirmed. Never force-push.

## 3. Release worktrees

For each linked worktree identified in step 1:

1. Inspect it: `git -C <path> status --short --branch`.
2. If it has uncommitted changes or unmerged commits, stop and report. Ask
   before using `--force`.
3. Release it:
   - If the session is inside that worktree and it was entered with the
     worktree tooling, call `exit_worktree` with action `remove`.
   - Otherwise `git worktree remove <path>` (add `--force` only with explicit
     confirmation).
4. `--keep-worktrees` in the arguments skips this whole step.
5. Finally `git worktree prune`.

Never remove the main worktree.

## 4. Return to main

From the main worktree:

```bash
cd <main-worktree>
git checkout main
git status --short --branch
```

Do not pull, reset, or clean unless the user asks. If `main` is checked out in
another worktree, git will refuse; report it instead of forcing.

## 5. Report

Close with a short summary: what was committed/stashed/discarded, which
worktrees were removed or kept, and the final `git status` line.

## Safety rules

- Destructive actions (discard changes, `--force`, worktree removal) always
  need an explicit confirmation naming what is lost.
- Never delete a worktree with unmerged commits or uncommitted changes without
  confirmation.
- Never force-push or rewrite history.
- If any step fails, stop and hand the situation back to the user rather than
  forcing past it.
