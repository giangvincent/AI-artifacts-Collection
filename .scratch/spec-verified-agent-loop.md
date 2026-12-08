## Problem Statement

Agent work in this repo (and across hosts) is often declared "done" on proxies: "it compiles", "looks good", "I checked". There is no portable, host-agnostic contract that requires proof against the real artifact, scopes verification to the changed surface, grades work adversarially without builder bias, gates irreversible actions, and turns failures into deterministic checks. Existing principle skills (`principle-prove-it-works`, `show-me-your-work`, `pstack-tdd`, `principle-never-block-on-the-human`) state standards but do not define a shared artifact envelope, phase loop, or skill pack that composes them.

## Solution

Deliver a portable verified-agent-loop bundle: one spec doc, one orchestrator skill (`verified-agent-loop`), and one standalone `verify` skill, implementing five fixed invariants — Verification-First (P1), User-Centric Simulation (P2), Adversarial Grading (P3), Safety Gatekeeping (P4), Deterministic Error Correction (P5). The bundle is Markdown/pointer records only, portable across Command Code, Codex, and Claude, referencing existing skills by name without copying their rules.

## User Stories

1. As an agent operator, I want a shared artifact envelope, so that every phase reads and writes the same record instead of ad-hoc notes.
2. As an agent operator, I want a fixed phase loop (Intake → Gate → Build → Prove → Judge → Done, with Correct looping back), so that verification and grading are never skipped.
3. As a builder, I want a required proof record per acceptance criterion, so that "done" cannot be claimed on proxies.
4. As a reviewer, I want non-proof claims ("compiled", "looks good", "I checked") hard-rejected, so that only real evidence counts.
5. As a builder, I want a scoped feature map of the changed user-facing surface, so that verification covers what actually changed.
6. As a reviewer, I want an end-user walkthrough (happy path plus failure/edge path), so that behavior is proven against the real UI/surface.
7. As a reviewer, I want an adversarial judge that sees only an artifact bundle, so that grading is not biased by builder rationale.
8. As a reviewer, I want judge findings with severity (blocker/major/minor) and a pass/fail verdict, so that issues are prioritized.
9. As an operator, I want one-way-door actions gated with a gate card (action, blast radius, rollback/undo, approval state), so that irreversible actions require explicit approval.
10. As an operator, I want reversible actions to proceed without blocking, so that the loop stays fast for safe work.
11. As a builder, I want failures to produce a correction record with a deterministic check or structural guard, so that the same failure cannot recur silently.
12. As an operator, I want prompt-only "remember next time" fixes banned, so that corrections are durable.
13. As a builder, I want `/verify` to own the Prove phase, so that proof collection is a single, repeatable action.
14. As a host integrator, I want portable policy separated from host-specific hard-block adapters, so that the core contract stays host-agnostic.
15. As a documentation reader, I want README/PORTABILITY/WORKFLOWS/GLOSSARY/docs to reference the bundle, so that the workflow is discoverable.
16. As a maintainer, I want the spec to be decision-complete, so that implementation proceeds with no unresolved design choices.
17. As a concurrent operator, I want artifacts to be pointer-friendly (paths/SHAs, no pasted blobs), so that records stay small and auditable.
18. As a reviewer, I want a "non-isolated" label when a fresh judge session is unavailable, so that isolation loss is visible.
19. As an operator, I want blocked checks recorded with a reason and unblock action, so that gaps are explicit.
20. As a maintainer, I want existing skills referenced by name only, so that their rules are not duplicated or drifted.

## Implementation Decisions

- Package: orchestrator skill `verified-agent-loop` + standalone action skill `verify` + spec doc. Invoked as `/verified-agent-loop` and `/verify`.
- Shared artifact envelope (Markdown, pointer-friendly): Goal, Acceptance criteria, Scope/non-goals, Changed surface, Constraints & risks, Artifact bundle pointers (diff/commit range, proof record, feature map, judge verdict, gate cards, correction records), Gate status (current phase, blocked? why).
- Phase loop: Intake → Gate (P4, cross-cutting before any risky action) → Build → Prove (P1+P2, owned by `/verify`) → Judge (P3) → Done. Correct (P5) is conditional and loops back to Prove (or Build if code changed).
- Done contract: envelope + proof record (`pass`) + scoped feature map (or no-user-facing-surface attestation) + judge verdict (`pass`) + no open one-way-door gate; any correction has a correction record.
- Blocked contract: named blocker with pointer (missing proof, failed judge, pending gate approval, infeasible check needing structural-guard record).
- P1 (Verification-First): proof record is a `## Proof record` section in the envelope, one entry per acceptance criterion / changed-surface check. Statuses `pass`/`fail`/`blocked` (blocked requires `blocked_reason` + `unblock`). Allowed evidence: executable command/test output, screenshot/video pointer, diff/commit range, read-only state value; manual observation allowed only when labeled `manual` and treated weakest. Hard reject of non-proof claims ("compiled", "looks good", "I checked") returns fail. `/verify` owns Prove: validates schema, runs/collects checks, writes proof record, returns pass/fail/blocked; delegates fixes to `pstack-tdd` and proof standard to `principle-prove-it-works`.
- P2 (User-Centric Simulation): feature map is a separate `feature-map.md` pointed from the envelope. Scope expands the envelope's Changed surface to all touched user-facing surfaces; non-user-facing changes get an attestation. Full map required only when a user-facing surface changes. Minimum evidence: happy path + failure/edge path when applicable (pointers). Schema per surface: entry points, elements/actions, states, happy path, failure/edge paths, evidence. P2 owns schema; P1 cites walkthrough pointers.
- P3 (Adversarial Grading): judge input bundle = goal, acceptance criteria, diff/changed surface, proof record, feature map (pointer-friendly). Hard exclusion of builder rationale/chat/design notes. Verdict `pass`/`fail` with findings severity `blocker`/`major`/`minor`; pass only with no blocker/major. Preferred fresh isolated session/subagent; fallback labeled `non-isolated` with stated limitations. Verdict stored as separate `judge-verdict.md` pointed from envelope. P3 owns verdict schema + isolation; cites `principle-prove-it-works` by name.
- P4 (Safety Gatekeeping): default reversible; one-way if matches taxonomy or no safe undo. Default taxonomy: delete/drop, force-push, publish, send, pay, credentials/secrets, production mutation (extensible). Gate card is separate `gate-card.md` pointed from envelope with Action, Blast radius, Rollback/undo, Approval state (`pending`/`approved`/`rejected`). One-way doors block on approval. Cites `principle-never-block-on-the-human` by name. Portable policy vs host hard-block adapters boundary: adapters out of scope (host-specific).
- P5 (Deterministic Error Correction): correction record is separate `correction-record.md` pointed from envelope with symptom, root cause, correction, guard/check (+ "why infeasible" when guard). Check preference order: unit/regression test → integration test → executable script → structural guard (smallest, only when 1-3 infeasible with explicit reason). Prompt-only "remember next time" is a hard reject. Loop-back to Prove or Build. Cites `pstack-tdd` and test workflows by name; references P1 and `show-me-your-work` by pointer.
- Composition: every new skill references existing skills (`principle-prove-it-works`, `show-me-your-work`, `pstack-tdd`, `principle-never-block-on-the-human`) by name with one `Relationship` line; no rule text is copied. P1-P5 own only their schemas/glue.
- Skill boundaries: `verified-agent-loop` is model-invoked orchestrator; `verify` is standalone action skill with `disable-model-invocation: true`.
- Repo touchpoints: spec at `docs/specs/verified-agent-loop.md`; skills at `skills/verified-agent-loop/SKILL.md` and `skills/verify/SKILL.md`; README, PORTABILITY, WORKFLOWS, GLOSSARY, and docs updated to reference the bundle and invariants by name. Non-normative adapter notes (Command Code/Codex/Claude hook points) deferred until core contract is stable.
- Design-done criteria: all P1-P5 contracts locked, orchestrator composition locked, spec/envelope paths defined, no open wayfinder tickets; implementation proceeds with no unresolved design choices (handoff `/to-spec` → `/to-tickets` → `/implement`).

## Testing Decisions

- A good test asserts external behavior and outcomes, not implementation details or internal structure.
- Proof records (P1) are validated for schema completeness and rejection of non-proof claims; tests should cover missing-evidence rejection and blocked-status handling.
- Feature-map (P2) tests should cover scope expansion and the no-user-facing-surface attestation.
- Judge (P3) tests should cover bundle-only input (no builder context) and severity-based pass/fail.
- Gate (P4) tests should cover classification of one-way vs reversible and approval-state transitions.
- Correction (P5) tests should cover the prompt-only ban and check-preference-order fallback.
- Prior art: existing repo skills (`principle-prove-it-works`, `show-me-your-work`, `pstack-tdd`) define the standards these tests enforce; tests should reference them rather than restate.

## Out of Scope

- Host-specific runtime hard-block implementations (hooks/mods/tooling); adapters only.
- Browser-automation/feature-crawler/CI enforcement tooling.
- Rewriting existing principle/pstack/ponytail skills.
- Running this loop against a real product during this planning effort.
- Non-normative adapter notes until core contract is stable.

## Further Notes

- Source of truth for all contracts: wayfinder map "Verified-agent loop: portable spec and skill pack" (closed) and its resolution comments on tickets #2-#8.
- This spec is decision-complete; no unresolved design choices remain. Implementation handoff: `/to-spec` (this) → `/to-tickets` → `/implement`.