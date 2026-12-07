---
name: verified-agent-loop
description: "Model-invoked orchestrator for the verified agent loop: runs Intake→Gate→Build→Prove→Judge→Done (with Correct loop-back) over a shared artifact envelope and pointer-only artifact bundle. References P1–P5 and existing skills by name; copies no rules."
---

# Verified Agent Loop

Model-invoked orchestrator for the verified agent loop. Owns the phase loop, the shared artifact envelope, and the artifact bundle pointers. References the P1–P5 invariants and existing skills by name; copies no rule text. Spec: `docs/specs/verified-agent-loop.md`.

## When to invoke

Invoke as `/verified-agent-loop` when work must be carried to a verified "done" rather than a proxy ("compiles", "looks good", "I checked"). The loop is phase-gated; verification and grading are never skipped.

## Invariants (referenced by name)

- P1 — Verification-First
- P2 — User-Centric Simulation
- P3 — Adversarial Grading
- P4 — Safety Gatekeeping
- P5 — Deterministic Error Correction

The invariants own their schemas/glue (proof record, feature map, judge verdict, gate card, correction record). This orchestrator owns the loop, envelope, and pointers only.

## Shared artifact envelope

All phases read and write the same Markdown record. Pointer-friendly: paths/SHAs, no pasted blobs. Fields:

- **Goal**
- **Acceptance criteria** (observable)
- **Scope / non-goals**
- **Changed surface** (files/components/routes/APIs/user flows)
- **Constraints & risks**
- **Artifact bundle** (pointers): diff/commit range, proof record, feature map, judge verdict, gate cards, correction records
- **Gate status** (current phase, blocked? why)

Phase-specific schemas are owned by P1–P5 and referenced from the envelope by pointer.

## Phase loop

Intake → Gate → Build → Prove → Judge → Done, with Correct as a conditional loop-back:

- **Intake** → emits the shared envelope.
- **Gate** (P4, cross-cutting before any risky action) → classifies reversible/one-way-door; emits a gate card; blocks on approval when one-way-door. May recur before any risky action.
- **Build** → emits candidate change + diff/commit-range pointer + updated changed-surface pointer.
- **Prove** (P1+P2, owned by `/verify`) → emits scoped feature map + end-user walkthrough evidence + proof record. No "done" claim without a proof record. Handoff to Judge is the proof bundle.
- **Judge** (P3) → consumes the artifact bundle only (goal, acceptance criteria, diff/changed surface, proof record, feature map; no builder rationale). Emits judge verdict.
- **Done** when Prove passes, Judge passes, and no one-way-door gate is pending approval.
- **Correct** (P5, conditional; not a happy-path phase) → on any failure/correction emits correction record + deterministic check or structural guard; returns to Prove (or Build if code changed).

## Done / blocked contract

- **Done** = envelope + proof record (`pass`) + scoped feature map (or no-user-facing-surface attestation) + judge verdict (`pass`) + no open one-way-door gate; any correction has a correction record.
- **Blocked** = named blocker with pointer (missing proof, failed judge, pending gate approval, infeasible check needing structural-guard record).

## Artifact bundle pointers

The envelope's Artifact bundle holds pointers only (paths/SHAs, no blobs):

- diff/commit range
- proof record (P1)
- feature map (P2) or no-user-facing-surface attestation
- judge verdict (P3)
- gate cards (P4), if any
- correction records (P5), if any

## Invocation procedure

1. **Intake**: create the shared envelope (Goal, acceptance criteria, scope/non-goals, changed surface, constraints/risks, empty artifact bundle, Gate status = Intake).
2. **Gate**: classify each planned risky action; create gate cards for one-way doors; block until approved.
3. **Build**: make the candidate change; record diff/commit-range and changed-surface pointers.
4. **Prove**: invoke `/verify` to collect proof (P1) and feature map/walkthrough evidence (P2); write into the envelope by pointer.
5. **Judge**: hand the artifact bundle (only) to an isolated judge (P3); record verdict pointer.
6. **Done/Correct**: if Prove and Judge pass and no gate is pending, mark Done. On any failure, run Correct (P5) to emit a correction record + guard, then return to Prove (or Build if code changed).

## Relationships

Relationship: P1 (Verification-First) — owns proof-record schema and glue; orchestrator owns loop/envelope and delegates Prove to `/verify`.
Relationship: P2 (User-Centric Simulation) — owns feature-map schema and walkthrough evidence; referenced by pointer.
Relationship: P3 (Adversarial Grading) — owns verdict schema and isolation rule; consumes the artifact bundle only.
Relationship: P4 (Safety Gatekeeping) — owns classification, gate card, and approval flow; Gate phase implements it.
Relationship: P5 (Deterministic Error Correction) — owns correction-record schema and prompt-only ban; Correct phase implements it.
Relationship: principle-prove-it-works — proof standard; referenced by name, rules not copied.
Relationship: show-me-your-work — decision/evidence trail convention; referenced by name, rules not copied.
Relationship: pstack-tdd — deterministic correction checks; referenced by name, rules not copied.
Relationship: principle-never-block-on-the-human — reversible-vs-irreversible baseline for P4; referenced by name, rules not copied.

## Boundaries

- Orchestrator only: phase loop, envelope, artifact bundle pointers. Does not own P1–P5 schemas.
- Does not copy rule text from referenced skills; one Relationship line per reference.
- `/verify` is the standalone action skill owning the Prove phase.
- Portable core contract; host-specific hard-block adapters are out of scope.
- Existing skills keep their own rules; none is merged or rewritten.
