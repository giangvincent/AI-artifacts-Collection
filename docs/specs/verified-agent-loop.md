# Verified Agent Loop

A portable, host-agnostic contract that requires proof against the real artifact, scopes verification to the changed surface, grades work adversarially without builder bias, gates irreversible actions, and turns failures into deterministic checks. The bundle is Markdown/pointer records only, portable across Command Code, Codex, and Claude. Existing principle/pstack skills are referenced by name; their rules are not copied.

---

## 1. Problem Statement

Agent work in this repo (and across hosts) is often declared "done" on proxies: "it compiles", "looks good", "I checked". There is no portable, host-agnostic contract that requires proof against the real artifact, scopes verification to the changed surface, grades work adversarially without builder bias, gates irreversible actions, and turns failures into deterministic checks. Existing principle skills (`principle-prove-it-works`, `show-me-your-work`, `pstack-tdd`, `principle-never-block-on-the-human`) state standards but do not define a shared artifact envelope, phase loop, or skill pack that composes them.

## 2. Solution

Deliver a portable verified-agent-loop bundle: one spec doc, one orchestrator skill (`agent-loop`), and one standalone `verify` skill, implementing five fixed invariants — Verification-First (P1), User-Centric Simulation (P2), Adversarial Grading (P3), Safety Gatekeeping (P4), Deterministic Error Correction (P5). The bundle is Markdown/pointer records only, portable across Command Code, Codex, and Claude, referencing existing skills by name without copying their rules.

## 3. User Stories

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

## 4. Implementation Decisions

### 4.1 Package and invocation

- Orchestrator skill `agent-loop`, invoked as `/agent-loop`.
- Standalone action skill `verify`, invoked as `/verify`.
- Spec doc at `docs/specs/verified-agent-loop.md`.
- Skills at `skills/agent-loop/SKILL.md` and `skills/verify/SKILL.md`.

### 4.2 Shared artifact envelope

All phases read and write the same Markdown record, pointer-friendly (paths/SHAs, no pasted blobs). Fields:

- **Goal**
- **Acceptance criteria** (observable)
- **Scope / non-goals**
- **Changed surface** (files/components/routes/APIs/user flows)
- **Constraints & risks**
- **Artifact bundle** (pointers): diff/commit range, proof record, feature map, judge verdict, gate cards, correction records
- **Gate status** (current phase, blocked? why)

Phase-specific schemas (proof record, feature map, judge verdict, gate card, correction record) are owned by P1–P5 and referenced from the envelope by pointer.

### 4.3 Phase loop

Intake → Gate → Build → Prove → Judge → Done, with Correct as a conditional loop:

- **Intake** → emits the shared envelope. (Automation layer adds a hard gate before Build: interactive interview → draft run artifact at `docs/automation/runs/<slug>.md` → recorded human approval; see `docs/specs/automation-loop.md` and `skills/agent-loop/SKILL.md` "Hard gate (must hold before build/test)".)
- **Gate** (P4, cross-cutting before any risky action) → classifies reversible/one-way-door; emits a gate card; blocks on approval when one-way-door. May recur before any risky action.
- **Build** → emits candidate change + diff/commit-range pointer + updated changed-surface pointer.
- **Prove** (P1+P2, owned by `/verify`) → emits scoped feature map + end-user walkthrough evidence + proof record. No "done" claim without a proof record. Handoff to Judge is the proof bundle.
- **Judge** (P3) → consumes the artifact bundle only (goal, acceptance criteria, diff/changed surface, proof record, feature map; no builder rationale). Emits judge verdict.
- **Done** when Prove passes, Judge passes, and no one-way-door gate is pending approval.
- **Correct** (P5, conditional; not a happy-path phase) → on any failure/correction emits correction record + deterministic check or structural guard; returns to Prove (or Build if code changed).

### 4.4 Done / blocked contract

- **Done** = envelope + proof record (`pass`) + scoped feature map (or no-user-facing-surface attestation) + judge verdict (`pass`) + no open one-way-door gate; any correction has a correction record.
- **Blocked** = named blocker with pointer (missing proof, failed judge, pending gate approval, infeasible check needing structural-guard record).

### 4.5 P1 — Verification-First

- The proof record lives as a `## Proof record` section inside the shared artifact envelope (Markdown, pointer-friendly; raw evidence stays in files/pointers, not inlined).
- One entry per acceptance criterion and per changed-surface check. A `/verify` run may add a one-line run header, but the rows are the contract.
- Status values: `pass`, `fail`, `blocked`. `blocked` requires `blocked_reason` and `unblock` (what is needed: env, access, data). `blocked` counts as not-pass for Done.

Allowed evidence types (proof):

- Executable command or test run with captured output (command + exit/result).
- Screenshot / video / artifact pointer showing the observed behavior.
- Diff or commit-range pointer for the change under proof.
- Read-only state value that confirms the UI/behavior (e.g. selected item id).
- Manual observation allowed only when labeled `manual` and treated as the weakest evidence; it never satisfies a criterion that could be checked executably.

Non-proof proxies do not count: "compiled", "looks good", "I checked", file mtimes, cached output, self-reports.

Canonical template (per entry):

```
### <criterion or changed-surface check>
- Check: <action/command or manual step>
- Observed result: <what actually happened, one line>
- Evidence: <pointer: path, SHA, file:line, screenshot, command output>
- Status: pass | fail | blocked
- (if blocked) Blocked reason: <...>
- (if blocked) Unblock: <...>
```

Rejection rule: hard reject — any "done" claim without a proof record is invalid; `/verify` returns `fail` and names the missing proof. The phrases "compiled", "looks good", "I checked" (and unlabeled proxies) are explicit failures, not warnings. A criterion with no runnable check and no evidence cannot be marked pass.

`/verify` scope (standalone skill): owns the Prove phase — validates proof-record schema, runs/collects the checks it can (commands, tests, screenshot/artifact pointers), writes the proof record into the envelope, and returns pass/fail/blocked. Delegates deterministic-fix authoring to `pstack-tdd` and proof-standard judgment to `principle-prove-it-works`; it does not invent fixes or stand in for the judge. Failure triage and correction records belong to P5; `/verify` only reports.

Composition: `/verify` cites `principle-prove-it-works` (proof standard) and `show-me-your-work` (trail convention) by name, reads/applies them, and does not copy rule text. One `Relationship` line per referenced skill. `show-me-your-work` rows may point at proof-record entries as evidence; the proof record is the canonical proof artifact, the TSV is the decision trail. P1 owns only the proof-record schema and glue; existing skills keep their own rules.

Done impact: Done requires proof record with `pass` for every acceptance criterion; any `fail` or `blocked` entry blocks Done and surfaces a named blocker pointer.

### 4.6 P2 — User-Centric Simulation

- The feature map lives as a separate `feature-map.md` artifact, pointed from the envelope's Artifact bundle (pointer-friendly; walkthrough evidence is pointers — screenshots/video/state values — not inlined).
- Scope rule: start from the envelope's declared Changed surface, then expand to every user-facing surface/flow it touches. Non-user-facing changes record a "no user-facing surface changed" attestation instead of an empty map. Nothing user-facing is dropped.
- Full feature map required when any user-facing surface changes; otherwise the attestation. Pure refactors/internal changes do not need a full map.
- Minimum end-user walkthrough evidence: always one happy-path walkthrough through the real UI/end-user surface; add at least one failure/edge-path walkthrough when the changed surface has error or boundary states. Evidence is pointers (screenshot/video/state value), captured twice where feasible (aligns with `principle-prove-it-works`).
- Feature-map schema (per surface/flow):

```
### <surface/flow name>
- Entry points: <how a user gets there>
- Elements/actions: <controls and what they do>
- States: <default, loading, empty, error, ...>
- Happy path: <steps + expected outcome>
- Failure/edge paths: <steps + expected outcome> (when applicable)
- Evidence: <pointers to walkthrough proof>
```

Composition: P2 owns the feature-map schema and walkthrough evidence. P1 proof-record entries cite walkthrough evidence pointers; the proof record is the pass/fail gate, the feature map is the scoped-surface view. `show-me-your-work` rows may point at feature-map sections as evidence pointers. Reference `principle-prove-it-works` (real-artifact standard) and `show-me-your-work` (trail convention) by name; do not copy rule text. P2 owns only the feature-map schema and glue.

Done impact: Done requires a feature map (or the no-user-facing-surface attestation) plus walkthrough evidence pointers for every changed user-facing surface. Missing map/evidence blocks Done with a named blocker pointer.

### 4.7 P3 — Adversarial Grading

- Judge input artifact bundle: exactly Goal, Acceptance criteria, diff/changed surface, proof record (P1), feature map (P2). Pointer-friendly (paths/SHAs), no pasted blobs.
- Hard exclusion of builder context: no builder rationale, design notes, chat history, or implementation commentary may reach the judge. Enforced by the orchestrator handoff; the judge prompt states the exclusion.
- Isolation rule: preferred — fresh isolated session/subagent that receives only the artifact bundle. Fallback when a fresh session is unavailable — same-session judge, verdict explicitly labeled `non-isolated`, must state what builder context it may have seen and limit claims accordingly; still judges on the bundle only.
- Verdict: `pass` or `fail`. Findings: each with severity `blocker`, `major`, or `minor`, plus a description and an evidence pointer (to diff/proof/feature-map). Verdict is `pass` only if there are no `blocker` or `major` findings.
- Verdict storage: separate `judge-verdict.md` artifact (or equivalent), pointed from the envelope's Artifact bundle. Pointer-friendly.

Composition: P3 owns only the verdict schema and isolation rule. It consumes P1 proof record and P2 feature map by pointer and cites `principle-prove-it-works` for the proof standard by name (no copied rules). Existing skills keep their own rules.

Done impact: Done requires a judge verdict of `pass` with no blocker/major findings. A `fail` or `non-isolated` verdict that surfaces blocker/major findings blocks Done with a named blocker pointer.

### 4.8 P4 — Safety Gatekeeping

- Classification rule: default reversible — an action proceeds without a gate unless it matches the one-way-door taxonomy or has no practical undo/rollback. Classification is stated on the gate card.
- Default one-way-door taxonomy: destructive data ops (delete/drop/truncate); history rewrites (force-push, rebase of shared branches); external/public actions (publish, send message/email, post); money movement (pay/charge/refund); secrets/credentials (create/rotate/revoke credentials, tokens, keys); production mutations (deploy to prod, config changes in prod, data migrations on prod). Extensible by domain; additions are documented per effort.
- Gate card: stored as a separate `gate-card.md` per gate, pointed from the envelope's Artifact bundle and reflected in Gate status. Required fields: Action (what will be done), Blast radius (what could be affected), Rollback/undo (how to revert, or "none"), Approval state (`pending` | `approved` | `rejected`). Optional: alternatives considered, owner, notes.
- Approval flow: a one-way-door gate starts `pending` and blocks execution until `approved`; `rejected` stops the action. Reversible actions do not create a gate card.
- Composition: P4 cites `principle-never-block-on-the-human` by name as the baseline — reversible actions proceed without blocking on a human; one-way doors block on approval. No copied rules. Portable policy owns classification, gate card, and approval flow. Host-specific runtime hard-block implementations (hooks/mods/tooling) remain out of scope and are treated as adapters that implement this policy.

Done impact: Done requires no open one-way-door gate pending approval. A `pending` or `rejected` gate blocks Done with a named blocker pointer.

### 4.9 P5 — Deterministic Error Correction

- Correction record: stored as a separate `correction-record.md` per correction, pointed from the envelope's Artifact bundle. Required fields: Symptom (what failed), Root cause (why), Correction (what changed), Guard/check (the deterministic check or structural guard that prevents recurrence, with a pointer), and (if structural guard) Why infeasible (why no executable check was feasible).
- Deterministic check preference order: (1) unit/regression test (preferred when a cheap local target exists); (2) integration test; (3) executable script/check; (4) structural guard (smallest: type, assertion, schema, lint rule) — only when 1–3 are infeasible, with an explicit "why infeasible" record.
- Ban on prompt-only fixes: hard reject — a correction without a guard/check record is invalid. "Remember next time" alone is an explicit failure; Done is blocked until a guard/check record exists.
- Loop-back: after recording, return to Prove (P1/P2) or to Build if code changed. Matches the phase loop locked above.

Composition: P5 owns the correction-record schema and the prompt-only ban. It cites `pstack-tdd` and existing test workflows by name for deterministic correction checks, and cites P1 (proof) and `show-me-your-work` (trail) by pointer/name. Correction records are pointed from the envelope; `show-me-your-work` rows may point at correction records. No copied rules.

Done impact: Done requires that any correction has a correction record with a guard/check. A correction lacking one blocks Done with a named blocker pointer.

### 4.10 Composition rules

- Every new skill references existing skills (`principle-prove-it-works`, `show-me-your-work`, `pstack-tdd`, `principle-never-block-on-the-human`) by name with one `Relationship` line; no rule text is copied.
- P1–P5 own only their schemas/glue.
- Existing skills keep their own rules; none is merged or rewritten.
- References: `principle-prove-it-works` (P1 proof standard), `show-me-your-work` (decision/evidence trail convention), `pstack-tdd` (deterministic correction checks), `principle-never-block-on-the-human` (reversible-vs-irreversible baseline for P4).

### 4.11 Skill boundaries

- `agent-loop` is a model-invoked orchestrator: owns the phase loop, envelope, and artifact bundle pointers; references P1–P5 and existing skills by name.
- `verify` is a standalone action skill with `disable-model-invocation: true`: owns the Prove phase and proof record; references P1–P2 and existing skills by name.
- Neither copies rule text from referenced skills; each adds one `Relationship` line per reference.

### 4.12 Repo touchpoints

- Spec: `docs/specs/verified-agent-loop.md`.
- Skills: `skills/agent-loop/SKILL.md`, `skills/verify/SKILL.md`.
- README, PORTABILITY, WORKFLOWS, GLOSSARY, and docs updated to reference the bundle and its invariants by name.
- Non-normative adapter notes (Command Code/Codex/Claude hook points) deferred until core contract is stable.

### 4.13 Design-done criteria

- All P1–P5 contracts locked (proof record, feature map, judge, gate, correction).
- Orchestrator composition and phase loop locked.
- Spec and envelope paths defined.
- No open wayfinder tickets remain on the map.
- Implementation then proceeds with no unresolved design choices (handoff: `/to-spec` → `/to-tickets` → `/implement`).

## 5. Testing Decisions

A good test asserts external behavior and outcomes, not implementation details or internal structure.

- Proof records (P1) are validated for schema completeness and rejection of non-proof claims; tests should cover missing-evidence rejection and blocked-status handling.
- Feature-map (P2) tests should cover scope expansion and the no-user-facing-surface attestation.
- Judge (P3) tests should cover bundle-only input (no builder context) and severity-based pass/fail.
- Gate (P4) tests should cover classification of one-way vs reversible and approval-state transitions.
- Correction (P5) tests should cover the prompt-only ban and check-preference-order fallback.
- Prior art: existing repo skills (`principle-prove-it-works`, `show-me-your-work`, `pstack-tdd`) define the standards these tests enforce; tests should reference them rather than restate.

## 6. Out of Scope

- Host-specific runtime hard-block implementations (hooks/mods/tooling); adapters only.
- Browser-automation/feature-crawler/CI enforcement tooling.
- Rewriting existing principle/pstack/ponytail skills.
- Running this loop against a real product during this planning effort.
- Non-normative adapter notes until core contract is stable.

## 7. Further Notes

- Source of truth for all contracts: wayfinder map "Verified-agent loop: portable spec and skill pack" (closed) and its resolution comments on tickets #2–#8.
- This spec is decision-complete; no unresolved design choices remain. Implementation handoff: `/to-spec` (this) → `/to-tickets` → `/implement`.
- Artifacts are Markdown/pointer records (path/link/issue comment), portable across hosts.
