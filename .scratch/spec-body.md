## Problem Statement

The `/to-qa` Stage 2 (execute) contract, locked in wayfinder ticket 04 and shipped in `skills/to-qa/SKILL.md`, has four gaps surfaced by cross-model review that make it non-executable or produce wrong verdicts:

1. **Missing Agent 2 independence rule.** Wayfinder ticket 05 locks "Agent 2 = fresh context, no Stage 1 mutation, evidence-based verdict," but ticket 04 and `SKILL.md` contain no fresh-context requirement. Stage 2 can be run by the same agent that generated Stage 1, defeating the anti-collusion guarantee the destination depends on.
2. **Coverage rule conflicts with the conscious-empty `SUSP` carve-out.** Ticket 04 requires every source ID to have ≥1 TC result, but tickets 02/03 allow conscious-empty `SUSP-n: None identified — <reason>` with `Verify by: N/A — reason` and no TC. Legitimate rows become `Not Tested`, forcing a false `INCOMPLETE`.
3. **Undefined release state for SUSP-only drift.** `SUSP`-only drift "may downgrade to `INCOMPLETE`" (ticket 04), but `INCOMPLETE` is defined solely as "≥1 `Not Tested` case." An all-`Pass` run with `SUSP` drift has no defined `Overall`.
4. **No drift-baseline tie-break or staleness detection.** The baseline is `acceptance-criteria.md` "cross-checked with" `traceability.md` with no precedence, and `--force` Stage 1 regeneration may leave a stale `execution-report.md` with only a warning.

## Solution

Amend the Stage 2 contract so it is deterministic and self-consistent: require Agent 2 independence, reconcile coverage with the conscious-empty `SUSP` carve-out, define the `Overall` verdict for `SUSP`-only drift, and add a baseline tie-break plus staleness detection. Record the amendment as an addendum to ticket 04's locked decision (per wayfinder, do not silently rewrite history) and update `skills/to-qa/SKILL.md` accordingly.

## User Stories

1. As an agent running `/to-qa execute`, I want a hard precondition that I run in a fresh context with no Stage 1 generation reasoning, so that acceptance is independent of generation.
2. As an agent running `/to-qa execute`, I want the coverage check to accept conscious-empty `SUSP` rows as satisfied (not `Not Tested`), so that a correctly specified feature is not reported `INCOMPLETE`.
3. As a release gate consumer, I want a deterministic `Overall` verdict when only `SUSP` sources drift, so that the gate is machine-evaluable.
4. As an agent running `/to-qa execute`, I want a defined winner when `acceptance-criteria.md` and `traceability.md` disagree, so that drift is evaluated against one baseline.
5. As an agent running `/to-qa execute`, I want a hard error when Stage 1 artifacts changed since the last run, so that drift is never evaluated against a stale baseline.
6. As a maintainer, I want the amendment recorded as an addendum to ticket 04 rather than a silent rewrite, so that the decision trail stays honest.
7. As a reviewer, I want contract checks (grep/structure) proving each of the above, so that regressions are caught.

## Implementation Decisions

- **Agent 2 independence (new precondition):** Stage 2 must be run by an agent in a fresh context with no access to Stage 1 generation reasoning; it may only read the frozen artifacts; it must not mutate them. Add to `SKILL.md` execute preconditions and to ticket 04 as an addendum. Surface as a one-line `Agent: independent (fresh context)` note in `execution-report.md` `## Summary`.
- **Coverage reconciliation:** a source ID satisfies coverage if it has ≥1 TC result OR is a conscious-empty `SUSP` (`SUSP-n: None identified — <reason>`) carrying `Verify by: N/A — reason`. The latter is recorded as a pseudo-result row with `Result: N/A (conscious-empty)` and does not count as `Not Tested`. Update ticket 04 coverage check and `SKILL.md`.
- **Release verdict for SUSP-only drift:** define `Overall` precedence unchanged (`FAIL > BLOCKED > INCOMPLETE > PASS`), with the rule that `SUSP`-only drift (omitted/weakened/misunderstood/silently changed on `SUSP` sources) does NOT force `FAIL` and does NOT force `INCOMPLETE`; it is recorded as a follow-up and `Overall` remains `PASS` with a `Notes: SUSP drift present — see follow-ups` line. Add an explicit verdict table to ticket 04 and `SKILL.md`.
- **Baseline tie-break:** when `acceptance-criteria.md` and `traceability.md` disagree, `acceptance-criteria.md` wins (it is the frozen criteria; traceability is derived). Document in ticket 04.
- **Staleness detection:** `execution-report.md` `## Summary` records a `Stage 1 fingerprint` (file names + sizes or hashes of the 5 Stage 1 artifacts at run time). On execute, if the current Stage 1 artifacts differ from the recorded fingerprint, hard-error: `QA execution error (<qa-dir>): Stage 1 artifacts changed since last run. Fix: re-run /to-qa generate or pass --force.` Update `SKILL.md` execute preconditions.
- **Recording:** append an `## Addendum (Stage 2 hardening)` section to ticket 04's Answer (do not edit the original locked text) and update `SKILL.md` Stage 2 section + execute preconditions. Update `map.md` Decisions-so-far with a pointer to the addendum.
- **`Blocked` vs `Not Tested`:** add a one-line decision rule to ticket 04: `Blocked` if a stated precondition or upstream ticket is unmet; otherwise `Not Tested`.

## Testing Decisions

- Contract checks against `skills/to-qa/SKILL.md` and ticket 04: presence of "fresh context"/independence precondition, conscious-empty coverage carve-out, SUSP-only drift verdict rule, baseline tie-break statement, staleness fingerprint, Blocked/Not Tested rule.
- Verify `execution-report.md` template in ticket 02/`SKILL.md` includes the new `Agent:` and `Stage 1 fingerprint` summary fields.
- Prior art: the deterministic grep/structure checks used in the prior run (`/tmp/wayfinder-qa.diff`); re-run equivalent checks after changes.
- Tests are behavioral contract checks (grep/structure), not implementation tests, since the deliverable is markdown.

## Out of Scope

- Upstream skill edits (`grill-with-ui`/`grill-me`/`to-spec`/`to-tickets`/`implement-spec`) — already out of scope for this effort.
- New test-runner tooling (execute stays agent-run checklist).
- The four fog items (machine-readable QA index, triage/label integration, monorepo behavior, `/qa-verify` alias) — remain in `map.md` Not yet specified.
- Rewriting ticket 04's original locked Answer text (amend via addendum only).

## Further Notes

- This spec amends a locked wayfinder decision; the implementation must append rather than overwrite, preserving the audit trail.
- Cross-model review findings that are documentation-only (broken `issues/` pointer in `map.md:34`) should be fixed in the same change.
EOF