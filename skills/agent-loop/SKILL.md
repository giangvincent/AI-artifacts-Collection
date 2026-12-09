---
name: agent-loop
description: "Model-invoked orchestrator for the agent loop and its automation layer: refined phase loop (plan→build→test→merge→review→self-improvement→plan), machine-readable envelope (YAML frontmatter), phase runner (resume, bounded retry), merge gating (P4), self-improvement (revised-plan proposal/approval/apply). References P1–P5 and existing skills by name; copies no rules. Invoked as /agent-loop."
---

# Agent Loop

Model-invoked orchestrator for the agent loop and its automation layer. Owns the phase loop (base + refined), the shared artifact envelope (human-readable body + machine-readable YAML frontmatter), and the artifact bundle pointers. References the P1–P5 invariants and existing skills by name; copies no rule text. Specs: `docs/specs/verified-agent-loop.md` (base) and `docs/specs/automation-loop.md` (automation layer).

## When to invoke

Invoke as `/agent-loop` when work must be carried to a verified "done" rather than a proxy ("compiles", "looks good", "I checked"). The loop is phase-gated; verification and grading are never skipped. The automation layer (refined phases, machine-readable envelope, runner, merge gating, self-improvement) is part of this same skill; no second orchestrator skill is created.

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
- **Artifact bundle** (pointers): diff/commit range, proof record, feature map, judge verdict, gate cards, correction records, revised plan
- **Gate status** (current phase, blocked? why)

Phase-specific schemas are owned by P1–P5 and referenced from the envelope by pointer. The same record also carries a machine-readable YAML frontmatter (see below); the Markdown body remains the human-readable envelope.

## Machine-readable envelope

Format: Markdown + YAML frontmatter. Single file, portable. The human-readable Markdown body (the envelope above) is preserved; a YAML frontmatter block carries the machine-readable fields. Concurrency is versioned read-modify-write; no host provides locking.

Schema (frontmatter):

```yaml
version: 1                          # required int; increments on every update (optimistic concurrency)
updated_at: <ISO-8601>              # optional
goal: <string>                      # required
acceptance_criteria: [<string>]     # required; observable statements (optional leading 'AC1:' id)
scope:
  in: [<string>]                    # required
  non_goals: [<string>]             # required
changed_surface: [<string>]         # required; files/components/routes/APIs/user flows
constraints_risks: [<string>]       # required
artifact_bundle:
  diff: <path-or-sha|null>          # pointer
  proof_record: <path|null>
  feature_map: <path|null>
  judge_verdict: <path|null>
  gate_cards: [<path>]
  correction_records: [<path>]
  revised_plan: <path|null>          # added by self-improvement
gate_status:
  current_phase: <string>           # required (refined phase name)
  blocked: <bool>                   # required
  reason: <string|null>             # required when blocked
```

- `branch` (required string) is defined by `docs/automation/runs/README.md` §3.2 (Monitor v1 additions); this skill records the chosen branch there and references that convention rather than redefining it.
- Concurrency: an update re-reads, increments `version`, and fails/retries if the version changed.
- Validation: convention + optional validator; schema is defined here. Portable first.
- Pointer-friendly: paths/SHAs, no pasted blobs. `current_phase` uses the refined phase names (plan, build, test, merge, review, self-improvement, done).

## Hard gate (must hold before build/test)

**No build or test phase, and no implementation work, may begin until all of the following hold. This gate is mandatory and non-bypassable.**

1. **Interactive interview first.** Before any plan is finalized, run an interactive interview in the style of `grilling` / `domain-modeling` / `wayfinder` (one question at a time, relentless, recommended answers) until the operator confirms enough information is captured. Gather, at minimum:
   - **Goal**
   - **Acceptance criteria** (observable)
   - **Scope / non-goals**
   - **Constraints & risks**
   - **Changed surface**
   - **Branch intent** (target branch / PR intent)
   Do not silently fill gaps; do not proceed on ambiguous acknowledgements ("sounds good", "sure", silence). Continue until the operator explicitly confirms shared understanding.

2. **Draft plan/spec + envelope artifact.** Produce a draft plan/spec and the shared envelope as a committed run file at `docs/automation/runs/<slug>.md` (per `docs/automation/runs/README.md`), with frontmatter populated (goal, acceptance_criteria, scope, changed_surface, constraints_risks, artifact_bundle, gate_status) and a human-readable body containing the draft plan/spec. Set `gate_status.current_phase = plan` and `gate_status.blocked = true` (awaiting approval) until approval is recorded. No build/test work may start from an in-memory or uncommitted draft.

3. **Explicit human approval, recorded.** Approval must be recorded in the run file before advancement. Minimum record (concrete, unambiguous): a line in the Markdown body of the form

   `Approved by human: <operator> — <ISO-8601 timestamp> — "<approval statement>"`

   placed under `## Approval record` or `## Hard gate approval`; the statement must reference the draft run path/slug. The orchestrator treats the absence of such a line, or an empty `<operator>`/`<timestamp>`/`<statement>`, as "not approved." Ambiguous acknowledgements do not count.

4. **Refusal.** If the recorded approval is missing, the orchestrator MUST stop, leave `current_phase = plan` with `blocked = true` and `reason = "hard gate: human approval missing"`, and ask the operator for approval. It MUST NOT enter `build` or `test`, MUST NOT invoke `/verify`, and MUST NOT start implementation work (edits, commits, or any tool action that changes the codebase) until the approval record exists. On approval, update the envelope (version++) and set `current_phase` to the next planned phase with `blocked = false`.

Relationship: this gate composes `grilling`, `domain-modeling`, and the interview style of `interview-me` by name; it references `docs/automation/runs/README.md` for the run-file convention. No rule text is copied.

## Branch policy (after plan approval, before build)

After the hard gate approval is recorded and before any build work that commits changes, the run must be on a feature branch. This step sits between hard-gate approval and build; no implementation commits occur on the default branch.

- Default base branch is `main` unless the run's "Branch intent" (gathered in the hard-gate interview) specifies otherwise.
- If the current branch is the default/non-feature branch: create and checkout `agent-loop/<slug>-<YYYYMMDD-HHMM>` from that default base, where `<slug>` is the run slug and the timestamp is local wall-clock at branch creation. Record the chosen branch in the envelope frontmatter `branch` (required string per `docs/automation/runs/README.md` §3.2) and/or the body.
- If already on a non-default/feature branch: ask the operator to confirm continuing there. On confirmation, record that branch in `branch`. On decline, create and checkout `agent-loop/<slug>-<YYYYMMDD-HHMM>` from the default base and record it.
- The `branch` field convention is owned by `docs/automation/runs/README.md` §3.2; this skill references it and does not redefine it.
- If branch creation/checkout fails, stop with `gate_status.blocked = true`, `reason = "branch policy: unable to establish feature branch"`, and hand off to the operator; do not enter `build`.

## Monitor launch (cross-cutting)

**Rule: when the envelope is written or resumed and no monitor is serving it, launch the monitor.** This applies at `plan` (first envelope write) and on resume alike — "resumed" is just "an envelope exists". Both invocation procedures reference this rule by name; its mechanics live here, once. The monitor is a read-only amenity: the loop never blocks, fails, or retries on a monitor problem.

Mechanics:

1. **Opt-out:** if `AGENT_LOOP_MONITOR=off`, skip entirely — no server, no `## Monitor` section, no probe.
2. **Probe first, never spawn blind:** GET `http://localhost:<port>/api/envelope` on the recorded port (default `4173` when unrecorded). If it responds for this envelope (`envelopePath` in the response matches this run's envelope path), reuse the running server and leave its `## Monitor` section as-is. Otherwise continue.
3. **Port scan:** try ports `4173` through `4183`.
4. **Launch:** run the bundled monitor as a background process: `node "${COMMANDCODE_SKILL_DIR}/monitor/server.js" --envelope <absolute-envelope-path> --port <port>` (resolve the skill directory as an absolute path when `${COMMANDCODE_SKILL_DIR}` is unavailable). Confirm with a probe before recording; a port whose server exits immediately with a server error is busy — move to the next.
5. **Record:** rewrite a `## Monitor` section in the envelope body, in place, with exactly three things: the URL, the PID (`kill <PID>` to stop), and the envelope path the server was pointed at. Take the PID from the listening port (`lsof -nP -iTCP:<port> -sTCP:LISTEN`), not from the launcher's `$!` — wrapper processes lie. Follow the envelope's versioned read-modify-write protocol; no frontmatter or schema change.
6. **Degrade, never block:** if all scan ports are busy or node is missing/unrunnable, print the manual command and continue.
7. **Liveness truth:** the HTTP probe decides liveness; the recorded PID exists for the operator's `kill`, never for the loop's decision (PID reuse lies).

## Phase loop (base contract)

Intake → Gate → Build → Prove → Judge → Done, with Correct as a conditional loop-back:

- **Intake** → emits the shared envelope.
- **Gate** (P4, cross-cutting before any risky action) → classifies reversible/one-way-door; emits a gate card; blocks on approval when one-way-door. May recur before any risky action.
- **Build** → emits candidate change + diff/commit-range pointer + updated changed-surface pointer.
- **Prove** (P1+P2, owned by `/verify`) → emits scoped feature map + end-user walkthrough evidence + proof record. No "done" claim without a proof record. Handoff to Judge is the proof bundle.
- **Judge** (P3) → consumes the artifact bundle only (goal, acceptance criteria, diff/changed surface, proof record, feature map; no builder rationale). Emits judge verdict.
- **Done** when Prove passes, Judge passes, and no one-way-door gate is pending approval.
- **Correct** (P5, conditional; not a happy-path phase) → on any failure/correction emits correction record + deterministic check or structural guard; returns to Prove (or Build if code changed).

## Refined phase loop (automation)

The refined phases map 1:1 onto the base loop, keeping all base phases (none dropped) and adding/expanding two. Refined names are the automation-graph labels over the same invariants:

- **plan** = Intake (emits the envelope; no single invariant owner).
- **Gate** stays cross-cutting before any risky action, including merge (P4).
- **build** = Build (emits candidate change + diff/commit-range pointer + updated changed-surface pointer).
- **test** = Prove (P1 Verification-First + P2 User-Centric Simulation, owned by `/verify`).
- **merge** = NEW phase between test and review, owned by P4 (gate card + approval; produces merge-ready state only — never auto-merges, never pushes a merge; loop ends at "ready to merge / PR guidance").
- **review** = Judge (P3 Adversarial Grading).
- **self-improvement** = Correct (P5) expanded: correction records + deterministic check/structural guard, plus a revised-plan proposal for human approval that feeds the next plan.
- **→ plan** = loop-back from self-improvement (instead of Correct returning only to Prove/Build).
- **Done** unchanged: exit condition (Prove pass + Judge pass + no pending one-way-door gate).

Invariant ownership is preserved from the base loop: P1+P2 own test/Prove, P3 owns review/Judge, P4 owns Gate and the new merge phase, P5 owns self-improvement/Correct. No phase is dropped or renamed at the canonical level.

## Done / blocked contract

- **Done** = envelope + proof record (`pass`) + scoped feature map (or no-user-facing-surface attestation) + judge verdict (`pass`) + no open one-way-door gate; any correction has a correction record. The merge phase reaches merge-ready without executing a merge; the run ends at "ready to merge / PR guidance" (manual merge).
- **Blocked** = named blocker with pointer (missing proof, failed judge, pending gate approval, infeasible check needing structural-guard record, branch policy failure).

## Artifact bundle pointers

The envelope's Artifact bundle holds pointers only (paths/SHAs, no blobs):

- diff/commit range
- proof record (P1)
- feature map (P2) or no-user-facing-surface attestation
- judge verdict (P3)
- gate cards (P4), if any
- correction records (P5), if any
- revised plan (self-improvement), if any

## Invocation procedure (base contract)

1. **Intake**: create the shared envelope (Goal, acceptance criteria, scope/non-goals, changed surface, constraints/risks, empty artifact bundle, Gate status = Intake). Hard gate (see "Hard gate (must hold before build/test)"): complete the interactive interview and commit the draft run artifact at `docs/automation/runs/<slug>.md` with recorded human approval before proceeding. After approval, apply the branch policy (see "Branch policy (after plan approval, before build)") before Build. When the run envelope is written or resumed, apply the monitor launch rule (see "Monitor launch (cross-cutting)").
2. **Gate**: classify each planned risky action; create gate cards for one-way doors; block until approved.
3. **Build**: make the candidate change; record diff/commit-range and changed-surface pointers.
4. **Prove**: invoke `/verify` to collect proof (P1) and feature map/walkthrough evidence (P2); write into the envelope by pointer.
5. **Judge**: hand the artifact bundle (only) to an isolated judge (P3); record verdict pointer.
6. **Done/Correct**: if Prove and Judge pass and no gate is pending, mark Done. On any failure, run Correct (P5) to emit a correction record + guard, then return to Prove (or Build if code changed).

## Refined invocation procedure (automation)

1. Read envelope frontmatter (`current_phase`, `blocked`, `version`); resume from `current_phase`.
2. Hard gate (see "Hard gate (must hold before build/test)"): before advancing past `plan`, complete the interactive interview, commit the draft run artifact at `docs/automation/runs/<slug>.md`, and record explicit human approval. If missing, stop at `plan` with `blocked = true`, `reason = "hard gate: human approval missing"`, and ask for approval; do not enter `build` or `test`. When the run envelope is written (the draft run artifact) or resumed, apply the monitor launch rule (see "Monitor launch (cross-cutting)").
2a. Branch policy (see "Branch policy (after plan approval, before build)"): after approval is recorded and before entering `build`, ensure the run is on a feature branch per the policy (create+checkout `agent-loop/<slug>-<YYYYMMDD-HHMM>` from the default base when on the default branch; confirm with the operator when already on a feature branch) and record the chosen branch in the envelope `branch` field. If branch establishment fails, stop at `plan` with `blocked = true` and do not enter `build`.
3. Phase order: plan(Intake) → [hard gate approval] → [branch policy] → Gate(cross-cutting, before any risky action) → build(Build) → test(Prove via `/verify`) → merge(P4 gate) → review(Judge, isolated subagent on artifact bundle only) → on pass: Done; on fail: self-improvement(Correct) → loop back to test (or build if code changed).
4. Gate (P4): classify reversible vs one-way-door before any risky action (incl. merge); emit gate card; block on approval for one-way doors; may recur.
5. test: invoke `/verify` (owns Prove); returns pass/fail/blocked.
   - Deterministic checks: during test/correction cycles, discover and run repo-appropriate deterministic checks (package scripts, CI hints) when available; reference P5 and pstack-tdd by name; do not claim pass without them.
6. merge: emit gate card and block on approval (one-way door); produces merge-ready state only and ends at "ready to merge / PR guidance" — never auto-merges and never pushes a merge. Auto-merge opt-in is documented at the host-adapter level but is not executed by this flow (see "Merge phase gating").
7. review: invoke isolated judge subagent on artifact bundle (goal, acceptance criteria, diff, proof record, feature map); hard-exclude builder rationale; verdict pass/fail with blocker/major/minor.
8. On any failure, auto-run Correct → test/build, bounded to 3 retries, then hand off to human with correction record.
9. Update envelope: increment `version` on each write (optimistic concurrency); on version conflict, re-read and retry.
10. Outputs: updated envelope (`current_phase`, `blocked`, `reason`, `artifact_bundle` pointers).

## Phase runner behaviour

- Entry: read envelope frontmatter (`current_phase`, `blocked`, `version`); resume from `current_phase`.
- Hard gate: before advancing from `plan` to `build`/`test`, verify the run file contains the recorded approval line (`Approved by human: ...`). If missing, set `blocked = true`, `reason = "hard gate: human approval missing"`, keep `current_phase = plan`, and stop to ask for approval. Never invoke `/verify` or start implementation work without it.
- Branch policy: after hard-gate approval and before `build`, apply the branch policy (create+checkout `agent-loop/<slug>-<YYYYMMDD-HHMM>` from the default base when on the default branch; confirm with the operator when already on a feature branch) and record the chosen branch in the envelope `branch` field. If branch establishment fails, set `blocked = true`, `reason = "branch policy: unable to establish feature branch"`, keep `current_phase = plan`, and stop. See "Branch policy (after plan approval, before build)".
- Resume: interrupted loops continue where they stopped; no phase is skipped or invoked out of order.
- Monitor launch: when the run envelope is written or resumed and no monitor is serving it, apply the monitor launch rule — probe-first, port scan, degrade to printed guidance; never block the loop. See "Monitor launch (cross-cutting)".
- Failure handling: auto-run Correct → test/build, bounded to 3 retries (matching host Stop-hook cap), then hand off to human with correction record.
- Envelope updates: increment `version` on each write; on conflict, re-read and retry.
- Outputs: updated envelope (`current_phase`, `blocked`, `reason`, `artifact_bundle` pointers).
- Portable core policy; host-specific adapters (runtime hard-block, scheduling/durability, skill invocation, merge execution, envelope storage) are out of scope of the core contract.

## Merge phase gating

- Merge gate card reuses the P4 gate-card schema (Action / Blast radius / Rollback-undo / Approval state), filled with merge-specific content:
  - Action: `merge <source> → <target>` (branch or PR).
  - Blast radius: changed files + target branch.
  - Rollback/undo: revert commit (git revert of the merge commit; record the revert SHA in the card post-merge).
  - Approval state: `pending` / `approved` / `rejected`.
- End state: the merge phase reaches **merge-ready** only — checks/proofs/gates satisfied per the rules — and emits "ready to merge / PR guidance". The loop **never auto-merges and never pushes a merge**; it does not execute the merge. The human operator performs the merge manually (or via their own PR workflow) using the guidance.
- Approval here means the human handles the merge manually: an `approved` gate card authorizes the operator to merge; it does not cause the runner or host to merge. On `rejected`, the merge phase stays blocked and the loop hands off to human.
- Auto-merge opt-in (documented, not executed by this flow): a config flag (e.g. `auto_merge: true`), default off, is a host-adapter-level concept. Even where a host adapter supports it, this session-driven flow does not invoke merge execution; the runner itself never executes merge and never pushes. The opt-in flag is recorded for host/adapter reference only.
- "Checks pass" at merge time = Prove (test) pass + no pending one-way-door gate + approval recorded. Merge occurs before review in the phase order (test → merge → review), so review (Judge) runs after the merge phase and may still fail, triggering self-improvement (Correct) loop-back. On a clean pass the run ends at merge-ready + "ready to merge / PR guidance".
- Rollback: revert commit (portable across hosts). Force-push/branch-reset is itself a one-way door and is not the default.
- Runner interaction: runner emits the gate card and blocks on approval; it never executes merge and never pushes. On approval, the gate card moves to `approved` and the run is marked merge-ready with "ready to merge / PR guidance"; the operator performs the merge. On rejection, the merge phase stays blocked and the loop hands off to human.
- Storage: gate card is a file pointed from the envelope's `artifact_bundle.gate_cards` (one per merge attempt).

## Self-improvement

- Inputs: judge verdict findings (blocker/major/minor), correction records (P5), proof-record failures, and feature-map gaps. Synthesizes a consolidated improvement proposal.
- Output: a separate `revised-plan.md` artifact, pointed from the envelope's `artifact_bundle.revised_plan`, containing a proposed updated goal / acceptance criteria / scope / changed surface, plus rationale and links to the triggering findings (judge verdict, correction records, proof record, feature map).
- Approval: captured via a P4-style gate card (Action = "apply revised plan", Approval state pending/approved/rejected). The revised-plan proposal is a one-way door (it changes the plan), so it is gated. Approval is never automatic.
- Apply on approval: the runner creates a new envelope version (version++) with goal/acceptance_criteria/scope/changed_surface updated from the approved proposal, archives the prior plan (pointer retained), and sets `current_phase = plan`.
- Trigger: self-improvement produces a revised-plan proposal when there are findings (blocker/major/minor) or correction records. On a clean pass (no findings, no corrections), no proposal is produced (optionally an empty "no changes" record).
- Interaction with envelope: adds `revised_plan: <path|null>` to `artifact_bundle`. The proposal is a separate file, not an in-place envelope edit, until approved.
- Deterministic checks: during test/correction cycles, discover and run repo-appropriate deterministic checks (package scripts, CI hints) when available; reference P5 and pstack-tdd by name; do not claim pass without them.
- Interaction with runner: self-improvement is the Correct phase expanded; on failure it auto-runs (bounded to 3 retries) and may emit a revised-plan proposal; on the final handoff (or on pass-with-minor-findings), the proposal is left for human approval without blocking Done.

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
- No second orchestrator skill: the phase runner extends this skill (automation layer).
- Portable (core): phase order and invariant ownership; envelope schema and concurrency protocol; gate classification and gate-card schema; judge input bundle (hard exclusion of builder rationale); correction record and guard preference order; skill and invariant references by name.
- Host-specific (adapters): runtime hard-block (exit 2 / deny / ask); scheduling and durability; skill invocation mechanism (context-invoked vs `$skill-name`); merge execution (git/PR); envelope storage. Adapters are out of scope of the core contract.
- Host extension-point findings (research ticket 22; branch `research/host-extension-points`; `docs/research/host-extension-points.md`) are non-normative adapter notes; see spec §4.8. No host supports unattended merge.
- Renamed from `verified-agent-loop` to `agent-loop`; host/Command Code touchpoints for the rename: `docs/agent-loop-commandcode-touchpoints.md`.
