# Gate card — merge phase, five-repo-skills-2026-12-16

- **Action:** commit run artifacts (9 skills, 2 plugin archives, extraction-log rows,
  check script + proof + feature map) directly to local `main` as `ccaa390`.
- **Blast radius:** local repository state only; no push, no PR, no remote change.
  Installs also landed in `~/.commandcode/skills/` and `~/.hermes/skills/` (user's
  own machine, reversible by deleting the copied folders).
- **Rollback/undo:** `git revert ccaa390` for the repo; `rm -rf` the installed skill
  folders listed in the feature map for the agents. No force operations required.
- **Approval state:** approved — operator approved the plan including "direct-to-main
  commits, no push" on 2026-12-16T15:13:47Z (see Approval record in the run
  envelope; branch-policy override recorded in frontmatter `constraints_risks`).
  Push/PR remains a separate one-way door deliberately NOT approved by this card.

## Full commit contents (disclosed after judge round 1)

Commit `ccaa390` also contains files belonging to the concurrent session's run
`context-mode-install-and-reextract-2026-12-16`: its `plugins/context-mode/` tree
(including bundled JS runtimes `pi/index.js` and `opencode/plugin.js`) plus three
top-level skill stubs swept from it — `skills/ctx-doctor/SKILL.md`,
`skills/ctx-stats/SKILL.md`, `skills/ctx-upgrade/SKILL.md`. Cause: that
session had untracked files in this shared checkout when this run ran
`git add plugins` (and the repo's skills tree was added by the same sweep);
they are the other run's intact artifacts, committed under this run's message;
the shared-branch rule (never rebase/reset a branch another session commits to)
forbids rewriting, so attribution is recorded here and in the correction record
instead. Correction round: 1 (2026-12-16).
