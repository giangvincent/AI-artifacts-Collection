# 06: Implement /to-qa skill and templates

**Type:** task
**Status:** resolved
**Claimed by:** commandcode (2026-12-07)
**Blocked by:** 01, 02, 03, 04

## Question

Implement the `/to-qa` skill in this repo based on the resolved contract. Create `skills/to-qa/SKILL.md` (and `agents/openai.yaml` if consistent with nearby skills) plus any minimal templates/assets the skill references. The skill must define both phases (generate + execute), enforce the input contract, generate the decided `docs/qa/<feature-slug>/` artifact set, and define the execution/drift report formats. Do not implement upstream skill edits (out of scope).

## Answer

Implemented on `ticket/06-to-qa-skill` (worktree `/Users/giangvincent/Documents/personal/AI Skills - Extensions - Plugins-ticket-06`), merged into integration branch `wayfinder/to-qa-workflow`.

- Added `skills/to-qa/SKILL.md` defining Stage 1 generate + Stage 2 execute, slug/input contract validation, hard-error/no-partial-output rules, mapping/coverage rules, frozen baseline/idempotency (`--force`), execution result contract, release rule, and Requirements Drift Detector.
- Added `skills/to-qa/agents/openai.yaml` consistent with nearby skills.
- Templates embedded in `SKILL.md` (no separate template assets needed).
- No upstream skill edits. No runnable code/tests applicable (markdown skill).
