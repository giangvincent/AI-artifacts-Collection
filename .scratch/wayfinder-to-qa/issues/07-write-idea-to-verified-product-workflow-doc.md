# 07: Write idea-to-verified-product workflow doc

**Type:** task
**Status:** resolved
**Claimed by:** commandcode (2026-12-07)
**Blocked by:** 05, 06

## Question

Write `docs/workflows/idea-to-verified-product.md` with the decided workflow, role boundaries, artifact chain (`Idea -> Requirements -> Specification -> Tickets -> Code -> Tests -> Verified Product`), and per-agent wiring notes for Codex, Claude, Command Code, and Pi Agent. Cross-link `/grill-with-ui` (or grill-me convention), `/to-spec`, `/to-tickets`, `/to-qa`, `/implement-spec`, and `/code-review-and-quality` with the decided handoff/independence rules.

## Answer

Implemented on `ticket/07-workflow-doc` (worktree `/Users/giangvincent/Documents/personal/ai-skills-wt-ticket-07`), merged into integration branch `wayfinder/to-qa-workflow`.

- Added `docs/workflows/idea-to-verified-product.md` with the locked 8-stage chain, artifact owners, gates, Agent 2 independence rule, `/to-qa` handoff contract (frozen Stage 1 / execute-owned report), per-agent wiring notes (Command Code concrete; Codex/Claude concrete-but-generic; Pi honest/generic), failure loopbacks, and out-of-scope/follow-ups.
- Cross-links included: `/grill-with-docs` / `/grill-me` (and `/grill-with-ui` noted as external alias not in repo), `/to-spec`, `/to-tickets`, `/to-qa`, `/implement-spec`, `/code-review-and-quality`.
- No upstream skill edits, no new config/runtime files.
