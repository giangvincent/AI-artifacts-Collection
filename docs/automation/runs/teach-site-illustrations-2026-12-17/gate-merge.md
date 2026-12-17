# Gate card — merge

- **Action:** merge `agent-loop/teach-site-illustrations-20261217-1112` → `main`
  (human performs the merge manually or via their own PR flow; this loop never
  executes the merge or pushes one).
- **Blast radius:** 4 files under `skills/teach-site/` (+173/−1: SKILL.md,
  templates/prompts/create.md, templates/assets/site.css,
  templates/tests/test_illustrations.js) plus run docs
  (`docs/automation/runs/teach-site-illustrations-2026-12-17*`). Outside git:
  hub mirror `~/.agents/skills/teach-site/` already carries the four files.
- **Rollback/undo:** `git revert` of the merge commit (record the revert SHA in
  this card post-merge). Hub mirror: re-copy the four files from the reverted
  state (the mirror has no git history).
- **Approval state:** approved — human operator, 2026-12-17 ~06:10 UTC
  (operator picked "Approved": merge-ready; the operator merges manually; the
  loop never executes the merge).
