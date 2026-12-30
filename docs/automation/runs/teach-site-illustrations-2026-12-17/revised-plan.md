# Revised-plan proposal — teach-site-illustrations-2026-12-17

Trigger: judge round 1 = pass with two minor findings (no blockers/majors).
Per the loop contract this proposal is left for human approval and does NOT
block Done. It is a one-way door (it changes the plan): apply only on explicit
approval via a P4-style gate card.

## Proposed updated scope (additions only)

1. **Strengthen AC2 enforcement** (judge minor 1): extend
   `templates/tests/test_illustrations.js` external-source detection to also
   catch SVG `<image href="…">` (external or `data:` hrefs) and CSS
   `url(http…)` / `url(data:…)` inside `<style>` or style attributes, plus two
   negative checks. Matches create.md's "no external URLs" rule exactly.
2. **Clarify AC6 wording** (judge minor 2, docs-only): SKILL.md Verification
   note that `test_correction_contract.js` and `test_history_render.js` need
   the course-repo root layout (assets/ sibling), while
   `test_illustrations.js` runs anywhere. No code change.

## Rationale

Finding 1 leaves a real hole: a creating agent could embed an external SVG
`<image>` or CSS `url()` and the contract test would stay green while the
lesson breaks offline. Finding 2 is wording drift only — the behavior is
correct and documented.

## Links to triggering findings

- `judge-1-pass.md` (both minors)
- `proof.md` (AC4, AC6 evidence)

## Not proposed

- No changes to create.md, site.css, server.py, or the hub mirror.
- No re-illustration of existing lessons (still a non-goal).

## Approval

Approval state: pending (P4 gate card required before applying; applying
creates a new envelope version and returns the run to build/test).
