# Automation Loop: phase runner + machine-readable envelope over verified-agent-loop

A portable, host-agnostic automation layer that refines the verified-agent-loop bundle (spec `docs/specs/verified-agent-loop.md`; orchestrator skill `agent-loop`; skill `verify`) by reference. It adds a machine-readable envelope, a phase runner that drives the refined phase loop (plan → build → test → merge → review → self-improvement → plan), a merge phase gated by P4 producing merge-ready state only (never auto-merge, never push merge), and a self-improvement phase that produces revised-plan proposals for human approval. Existing skills and invariants are referenced by name; their rules are not copied. Portable core policy; host-specific runtime, scheduling, skill invocation, merge execution, and envelope storage are adapters.

---

## 1. Problem Statement

The verified-agent-loop bundle defines a portable "done" contract (phases Intake → Gate → Build → Prove → Judge → Done with Correct loop-back, five invariants P1–P5, a shared Markdown envelope), but it is Markdown-only and model-invoked by hand. There is no automation layer: no machine-readable envelope for programmatic phase resumption or validation, no runner to drive the loop, no merge phase (merge is implicit in Done), and no self-improvement that feeds revised plans back into planning. Operators must manually invoke each phase and hand-edit Markdown envelopes, which breaks down under concurrent operators and makes unattended loops impossible. Existing principle/pstack skills state standards but do not define this automation layer.

## 2. Solution

Deliver a portable automation-loop bundle that refines verified-agent-loop by reference: (1) a machine-readable envelope (Markdown + YAML frontmatter, versioned, optimistic concurrency) coexisting with the human-readable body; (2) a phase runner (extending the agent-loop orchestrator skill) that drives the refined phase loop plan → build → test → merge → review → self-improvement → plan, with Gate cross-cutting before any risky action; (3) a merge phase gated by P4 that produces merge-ready state only (never auto-merges, never pushes a merge; ends at "ready to merge / PR guidance") with revert-commit rollback; (4) a self-improvement phase that analyzes findings and produces a revised-plan proposal for human approval, applying via a new envelope version. Portable core policy; host-specific adapters (hooks/mods) for runtime hard-block, scheduling, skill invocation, merge execution, and envelope storage. Existing skills and invariants referenced by name only.

## 3. User Stories

1. As an agent operator, I want a machine-readable envelope, so that phase state can be read and written programmatically instead of hand-parsed Markdown.
2. As an agent operator, I want the envelope to keep a human-readable body, so that humans and machines read the same record.
3. As a concurrent operator, I want versioned optimistic concurrency on the envelope, so that simultaneous updates are detected instead of silently lost.
4. As an operator, I want a phase runner that drives the loop, so that phases are not skipped or invoked out of order.
5. As an operator, I want the runner to resume from the current phase, so that interrupted loops continue where they stopped.
6. As a builder, I want a distinct merge phase, so that merging is an explicit, gated step rather than implicit in Done.
7. As an operator, I want merge to be a one-way door by default, so that irreversible merges require approval.
8. As an operator, I want an opt-in auto-merge flag documented at the host-adapter level (default off), so that a host adapter may perform the merge only when checks pass and approval is granted; this session-driven flow still ends at merge-ready / PR guidance and never merges.
9. As an operator, I want revert-commit rollback recorded on the merge gate card, so that a bad merge can be undone.
10. As a reviewer, I want review (adversarial judge) to run after merge, so that merged work is still graded.
11. As a builder, I want failures to auto-run self-improvement (Correct) and loop back, so that corrections happen without manual re-invocation.
12. As an operator, I want bounded retries (3) then handoff, so that a stuck loop does not run forever.
13. As an operator, I want self-improvement to propose a revised plan, so that the next plan reflects what was learned.
14. As an operator, I want human approval before a revised plan applies, so that the plan is not silently rewritten.
15. As a reviewer, I want the revised plan to record its triggering findings, so that the proposal is auditable.
16. As a host integrator, I want portable core policy with host-specific adapters, so that the contract stays host-agnostic.
17. As a host integrator, I want the adapter boundary documented, so that each host knows what it must implement.
18. As a maintainer, I want existing skills and invariants referenced by name only, so that their rules are not duplicated or drifted.
19. As a concurrent operator, I want artifacts pointer-friendly (paths/SHAs, no pasted blobs), so that records stay small and auditable.
20. As a documentation reader, I want README/PORTABILITY/WORKFLOWS/GLOSSARY/docs to reference the bundle, so that the bundle is discoverable.
21. As a maintainer, I want the spec decision-complete, so that implementation proceeds with no unresolved design choices.
22. As an operator, I want host extension-point findings captured, so that adapter expectations are grounded in real host capabilities.
23. As an operator, I want merge to never be unattended (no host supports it), so that the one-way-door stance is enforced everywhere.
24. As an operator, I want judge isolation via subagents on all hosts, so that adversarial grading is implementable everywhere.

## 4. Implementation Decisions

### 4.1 Package and invocation

- Spec doc at `docs/specs/automation-loop.md` (refines `docs/specs/verified-agent-loop.md` by reference; does not replace it).
- The phase runner extends the existing orchestrator skill `agent-loop` (`/agent-loop`); no second orchestrator skill is created. The skill gains the refined phases (merge, self-improvement) and the machine-readable envelope.
- Standalone skill `verify` (`/verify`) continues to own the Prove phase (P1+P2).
- New artifact types: machine-readable envelope (frontmatter), merge gate card, revised-plan proposal (pointed from the envelope).

### 4.2 Machine-readable envelope

- Format: Markdown + YAML frontmatter. The human-readable Markdown body (the verified-agent-loop envelope) is preserved; a YAML frontmatter block carries the machine-readable fields. Single file, portable; hosts already parse Markdown.
- Schema (frontmatter):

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
  revised_plan: <path|null>          # added by self-improvement (see §4.7)
gate_status:
  current_phase: <string>           # required (refined phase name)
  blocked: <bool>                   # required
  reason: <string|null>             # required when blocked
```

- `branch` (required string) is defined by `docs/automation/runs/README.md` §3.2 (Monitor v1 additions); the envelope records the chosen branch there. This spec references that convention and does not redefine it.
- Concurrency: versioned read-modify-write (optimistic concurrency). An update re-reads, increments `version`, and fails/retries if the version changed. No host provides locking (research ticket 22 confirmed), so the envelope carries its own protocol.
- Validation: convention + optional validator. The schema is defined in the spec; an optional small validator may be provided but is not a hard dependency. Portable first.
- Pointer-friendly: paths/SHAs, no pasted blobs. `current_phase` uses the refined phase names (plan, build, test, merge, review, self-improvement, done).

### 4.3 Phase loop (refined)

The refined phases map 1:1 onto the verified-agent-loop phase loop, keeping all verified-agent-loop phases (none dropped) and adding/expanding two:

- **plan** = Intake (emits the envelope; no single invariant owner). Hard gate: interview → draft run artifact → recorded human approval must complete before `build`/`test` (see `skills/agent-loop/SKILL.md`).
- **Gate** stays cross-cutting before any risky action, including merge (P4).
- **build** = Build (emits candidate change + diff/commit-range pointer + updated changed-surface pointer).
- **test** = Prove (P1 Verification-First + P2 User-Centric Simulation, owned by `/verify`).
- **merge** = NEW phase between test and review, owned by P4 (gate card + approval; produces merge-ready state only — never auto-merges, never pushes a merge; ends at "ready to merge / PR guidance").
- **review** = Judge (P3 Adversarial Grading).
- **self-improvement** = Correct (P5) expanded: correction records + deterministic check/structural guard, plus a revised-plan proposal for human approval that feeds the next plan.
- **→ plan** = loop-back from self-improvement (instead of Correct returning only to Prove/Build).
- **Done** unchanged: exit condition (Prove pass + Judge pass + no pending one-way-door gate).

Invariant ownership is preserved from verified-agent-loop: P1+P2 own test/Prove, P3 owns review/Judge, P4 owns Gate and the new merge phase, P5 owns self-improvement/Correct. No phase is dropped or renamed at the canonical level; the refined names are the automation-graph labels over the same invariants.

### 4.4 Phase runner interface

The runner extends the agent-loop orchestrator skill (no second skill). It drives the refined phase loop over the machine-readable envelope:

- Entry: read envelope frontmatter (`current_phase`, `blocked`, `version`); resume from `current_phase`.
- Phase order: plan(Intake) → [hard gate approval] → [branch policy] → Gate(cross-cutting, before any risky action) → build(Build) → test(Prove via `/verify`) → merge(P4 gate) → review(Judge, isolated subagent on artifact bundle only) → on pass: Done; on fail: self-improvement(Correct) → loop back to test (or build if code changed).
- Hard gate (pre-build/test): before advancing past `plan`, complete an interactive interview, commit a draft plan/spec + envelope at `docs/automation/runs/<slug>.md`, and record explicit human approval in the run (minimum record: `Approved by human: <operator> — <ISO-8601> — "<statement>"`). The runner refuses to enter `build`/`test` or start implementation work without it; see `skills/agent-loop/SKILL.md` "Hard gate (must hold before build/test)".
- Branch policy (after plan approval, before build): if on the default/non-feature branch (default `main`), create+checkout `agent-loop/<slug>-<YYYYMMDD-HHMM>` from that base; if on a feature branch, confirm with the operator before continuing; record the chosen branch in the envelope `branch` field (per `docs/automation/runs/README.md` §3.2). See `skills/agent-loop/SKILL.md` "Branch policy (after plan approval, before build)".
- Gate (P4): classify reversible vs one-way-door before any risky action (incl. merge); emit gate card; block on approval for one-way doors; may recur.
- test: invoke `/verify` (owns Prove); returns pass/fail/blocked.
- Deterministic checks: during test/correction cycles, discover and run repo-appropriate deterministic checks (package scripts, CI hints) when available; reference P5 and pstack-tdd by name; do not claim pass without them.
- merge: runner does NOT auto-merge and does NOT push a merge; emits gate card, blocks on approval (one-way door), and reaches merge-ready state only, ending at "ready to merge / PR guidance" (manual merge). Auto-merge opt-in is documented at the host-adapter level but is not executed by this session-driven flow; the runner never executes merge. See §4.6.
- review: invoke isolated judge subagent on artifact bundle (goal, acceptance criteria, diff, proof record, feature map); hard-exclude builder rationale; verdict pass/fail with blocker/major/minor.
- Failure handling: auto-run Correct → test/build, bounded to 3 retries (matching host Stop-hook cap), then hand off to human with correction record.
- Envelope updates: increment `version` on each write (optimistic concurrency, 4.2); on version conflict, re-read and retry.
- Outputs: updated envelope (`current_phase`, `blocked`, `reason`, `artifact_bundle` pointers).

### 4.5 Adapter boundary (portable core vs host-specific)

Portable (core):
- Phase order and invariant ownership.
- Envelope schema and concurrency protocol.
- Gate classification and gate-card schema.
- Judge input bundle (hard exclusion of builder rationale).
- Correction record and guard preference order.
- Skill and invariant references by name.

Host-specific (adapters): runtime hard-block (exit 2 / deny / ask), scheduling and durability, skill invocation mechanism (context-invoked vs `$skill-name`), merge execution (git/PR), envelope storage. Per-host adapter notes are non-normative and deferred until the core contract is stable (research ticket 22 captured them).

### 4.6 Merge phase

- Merge gate card reuses the verified-agent-loop P4 gate-card schema (Action / Blast radius / Rollback-undo / Approval state), filled with merge-specific content:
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

### 4.7 Self-improvement phase

- Inputs: judge verdict findings (blocker/major/minor), correction records (P5), proof-record failures, and feature-map gaps. Synthesizes a consolidated improvement proposal.
- Output: a separate `revised-plan.md` artifact, pointed from the envelope's `artifact_bundle.revised_plan`, containing a proposed updated goal / acceptance criteria / scope / changed surface, plus rationale and links to the triggering findings (judge verdict, correction records, proof record, feature map).
- Approval: captured via a P4-style gate card (Action = "apply revised plan", Approval state pending/approved/rejected). The revised-plan proposal is a one-way door (it changes the plan), so it is gated. Approval is never automatic.
- Apply on approval: the runner creates a new envelope version (version++) with goal/acceptance_criteria/scope/changed_surface updated from the approved proposal, archives the prior plan (pointer retained), and sets `current_phase = plan`.
- Trigger: self-improvement produces a revised-plan proposal when there are findings (blocker/major/minor) or correction records. On a clean pass (no findings, no corrections), no proposal is produced (optionally an empty "no changes" record).
- Interaction with envelope: adds `revised_plan: <path|null>` to `artifact_bundle`. The proposal is a separate file, not an in-place envelope edit, until approved.
- Deterministic checks: during test/correction cycles, discover and run repo-appropriate deterministic checks (package scripts, CI hints) when available; reference P5 and pstack-tdd by name; do not claim pass without them.
- Interaction with runner: self-improvement is the Correct phase expanded; on failure it auto-runs (bounded to 3 retries) and may emit a revised-plan proposal; on the final handoff (or on pass-with-minor-findings), the proposal is left for human approval without blocking Done.

### 4.8 Host extension points (research findings, non-normative)

Grounded in research ticket 22 (findings on branch `research/host-extension-points` at `docs/research/host-extension-points.md`):

- No host supports unattended merge; merge stays a one-way door requiring human approval on all three hosts. Automations should open draft PRs only.
- Command Code: richest in-process API (mods + 4-event hooks), no daemon, no inline `ask`; cron is in-session only (max 50, 7-day expiry). Best for interactive loops.
- Claude Code: richest hook surface (inline `ask` holds) + cloud routines (survive closed laptop) + subagents for judge isolation. Best for gated and unattended loops.
- Codex: strongest unattended automation (worktrees + rules + cloud automations) + skills via `$skill-name`; `ask` parsed but unsupported (deny only). Best for unattended draft-PR loops.
- Judge isolation available on all three via subagents, so P3's fresh-session preference and `non-isolated` fallback labeling are implementable everywhere.
- P4 gating differs by host: only Claude Code supports inline `ask` holds; Command Code and Codex must implement one-way doors as hard blocks (exit 2 / deny) with an external approval step.
- Skill invocation is not uniform: context-invoked (Command Code/Claude Code) vs `$skill-name` in prompt (Codex).
- No host provides envelope concurrency control; the versioned read-modify-write protocol (4.2) is the core's own.
- Scheduling durability: only Claude Code routines and Codex cloud automations survive a closed laptop.

### 4.9 Composition and boundaries

- Every new skill references existing skills (`agent-loop`, `verify`, `principle-prove-it-works`, `show-me-your-work`, `pstack-tdd`, `principle-never-block-on-the-human`) by name with one `Relationship` line; no rule text is copied.
- P1–P5 own only their schemas/glue; this bundle owns the automation layer (envelope, runner, merge, self-improvement) and references P1–P5 by name.
- Portable policy vs host hard-block adapters boundary: adapters are out of scope of the core contract (host-specific), mirroring verified-agent-loop P4.

### 4.10 Repo touchpoints

- Spec at `docs/specs/automation-loop.md`.
- Skills: update `skills/agent-loop/SKILL.md` (refined phases, envelope, runner); `skills/verify/SKILL.md` unchanged (owns Prove).
- README, PORTABILITY, WORKFLOWS, GLOSSARY, and docs updated to reference the bundle and its invariants by name.
- Non-normative adapter notes (Command Code/Codex/Claude hook points) deferred until core contract is stable.

### 4.11 Design-done criteria

All contracts above locked (envelope schema + concurrency + validation, phase loop mapping, runner interface + adapter boundary, merge gate card + merge-ready/no-auto-merge + rollback, self-improvement proposal + approval + apply), orchestrator composition locked, spec/envelope paths defined, no open wayfinder tickets. Implementation proceeds with no unresolved design choices (handoff `/to-spec` → `/to-tickets` → `/implement`).

## 5. Testing Decisions

- Test external behavior, not implementation details: a good test asserts the envelope schema (required fields, types, version increment on update, conflict detection on stale version), the runner's phase transitions (resumes from `current_phase`, runs phases in order, blocks on one-way doors, bounded retry then handoff), the merge gate card (approval states, merge-ready gating), and the self-improvement proposal (triggers on findings/corrections, approval required, new envelope version on apply).
- Modules to test: envelope frontmatter schema validation (optional validator), runner phase-transition logic, merge gate-card state machine, self-improvement trigger/apply logic.
- Prior art: verified-agent-loop bundle tests (file/contract checks in `.audit/verified-agent-loop.tsv` and `.scratch/`); `to-qa` skill deterministic checks (`FAILS=0` pattern); principle skills referenced by name for proof standard.
- Seams: a single seam at the machine-readable envelope frontmatter (schema validation + versioned read-modify-write). Host adapters, skills, and invariants are tested by their hosts and by reference; adding per-host seams would multiply the seam count. The ideal number is one.

## 6. Out of Scope

- Rewriting or replacing the verified-agent-loop bundle; this spec refines it by reference.
- Host-specific runtime hard-block implementations beyond the adapter contract (adapters only).
- CI / PR enforcement integration specifics (how the loop gates merges in CI).
- Browser / feature-crawler automation for capturing P2 walkthrough evidence.
- Scheduling / watcher layer for the phase runner (event triggers vs manual).
- One-way-door taxonomy edge cases (migrations, staging deploys, external messages, secrets rotation) — carried over from verified-agent-loop.
- Per-host adapter notes (Command Code hooks/mods, Claude Code, Codex) — non-normative, deferred until core contract stable.
- Running this loop against a real product during this planning effort.

## 7. Further Notes

- Map: [Automation loop engineering: phase runner + machine-readable envelope over verified-agent-loop](https://github.com/giangvincent/AI-artifacts-Collection/issues/16) (closed; design complete).
- Research: host extension points findings on branch `research/host-extension-points` at `docs/research/host-extension-points.md` (research ticket 22).
- Verified-agent-loop bundle remains the base contract; this bundle references its invariants P1–P5 by name and does not duplicate their rules.
- Deferred fog items from the map's "Not yet specified" remain deferred; they graduate as the frontier advances in future efforts.
