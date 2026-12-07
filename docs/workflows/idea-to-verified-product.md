# Idea to Verified Product

A workflow definition for running an idea from discovery through to a verified, releasable product using the skills in this repo. It is a **planning/execution chain and a set of handoff rules**, not a new runtime, config system, or tool. Every artifact it names already has a home in this repo; some (like grill notes) are optional and human/agent-authored rather than skill-produced.

---

## 1. Purpose and scope

**In scope.** The end-to-end chain `Idea -> Requirements -> Specification -> Tickets -> Code -> Tests -> Verified Product`, its stage gates, the independence rule for the second agent, the `/to-qa` handoff contract, and per-agent wiring notes for Command Code, Codex, Claude Code, and Pi Agent.

**Out of scope (see §8).** Editing upstream skills, adding a machine-readable QA index, triage/label integration, monorepo ownership rules, and any new runtime/config. This document only describes how to drive the existing skills in order.

**Core principle.** Each stage has exactly one owner and produces exactly one handoff artifact. Later stages are consumers of earlier artifacts; they may reference and verify them, never silently rewrite them. Acceptance criteria are frozen at QA prep (Stage 4) and stay frozen through delivery.

---

## 2. Artifact chain (with owners)

```
Idea
  -> Requirements   (grill notes / decided requirements)        owner: Human + Agent 1
  -> Specification  (spec published to the issue tracker)       owner: Agent 1
  -> Tickets        (tracer-bullet ticket set, blocking edges)  owner: Agent 1
  -> Code           (implementation on an integration branch)   owner: Agent 1
  -> Tests          (unit/integration tests + QA test cases)    owner: Agent 1 (build) / Agent 2 (run)
  -> Verified Product (execution report + review verdict)        owner: Agent 2 (independent)
```

Concrete artifact locations (repo conventions):

| Artifact | Location | Produced by |
|---|---|---|
| Grill notes / decided requirements | `docs/grill/<feature-slug>.md` when a grill file is used; otherwise carried in the spec | Human + Agent 1 (discovery; `/grill-with-docs` or `/grill-me` inform it, but neither creates this file) |
| Specification | issue tracker (or an agreed spec path, e.g. `.scratch/<feature-slug>/spec.md`) | `/to-spec` |
| Tickets | issue tracker, or `.scratch/<feature-slug>/issues/<NN>-<slug>.md` | `/to-tickets` |
| QA artifacts (frozen Stage 1) | `docs/qa/<feature-slug>/` — `qa-strategy.md`, `acceptance-criteria.md`, `qa-checklists.md`, `test-cases.md`, `traceability.md` | `/to-qa generate` |
| QA execution report (Stage 2) | `docs/qa/<feature-slug>/execution-report.md` | `/to-qa execute` |
| Code + tests | integration branch / PR | `/implement-spec` (or `/implement` per ticket) |
| Code-review findings | review output on the PR/diff | `/code-review-and-quality` |

**Owners.** Agent 1 = the agent session that discovers, plans, prepares QA, and implements. Agent 2 = an independent agent session that reviews code and runs acceptance QA. The same human drives both; "independent" refers to context and authority, not to the person (see §4).

---

## 3. Canonical stages (table + entry/exit criteria)

| Stage | Role | Input | Output (handoff) | Gate (exit criteria) |
|---|---|---|---|---|
| 1. Discovery | Human + Agent 1 (HITL) | idea / problem | grill notes / decided requirements (`docs/grill/<feature-slug>.md` when used) | human confirms shared understanding |
| 2. Planning/spec | Agent 1 | grill/requirements | spec (issue tracker or agreed spec path) | spec published |
| 3. Ticketing | Agent 1 | spec | ticket set with blockers/frontier | tickets published |
| 4. QA prep | Agent 1 | `<feature-slug>` + QA source (grill preferred, else spec) + tickets (optional context) | frozen `docs/qa/<feature-slug>/` Stage 1 artifacts: `qa-strategy.md`, `acceptance-criteria.md`, `qa-checklists.md`, `test-cases.md`, `traceability.md` | `/to-qa generate` passes the input contract; Stage 1 baseline frozen |
| 5. Implementation | Agent 1 | tickets/spec + QA artifacts (read-only) | code + tests on an integration branch/PR | tests/checks pass; no acceptance-criteria edits |
| 6. Independent code review | Agent 2 (independent) | diff/PR + spec/tickets | review findings / fixes | review issues resolved |
| 7. Independent acceptance QA | Agent 2 (independent) | frozen QA artifacts + built product/evidence | `docs/qa/<feature-slug>/execution-report.md` (results + drift + recommendation) | `/to-qa` release rule (FAIL > BLOCKED > INCOMPLETE > PASS; REQ/CRIT drift => FAIL) |
| 8. Delivery | Human + Agent 1/2 | passing report + review | merged/released/verdict recorded | human accepts release |

### Entry/exit criteria in practice

- **Stage 1 → 2:** the interview reaches an empty frontier (every branch visited, nothing silently assumed) and the human confirms the shared understanding. `/grill-with-docs` leaves `GLOSSARY.md` and ADRs behind; `/grill-me` leaves only the transcript.
- **Stage 2 → 3:** the spec is published with Problem Statement, Solution, User Stories, Implementation Decisions, Testing Decisions, Out of Scope, Further Notes, and proposed test seams confirmed by the human.
- **Stage 3 → 4:** tickets are published with blocking edges; the frontier is non-empty (at least one ticket can start).
- **Stage 4 → 5:** `/to-qa generate <feature-slug>` succeeds against the input contract (single QA source carrying `## Requirements`, `## Critical points`, `## Suspicion points` with stable `REQ/CRIT/SUSP-<n>` items). No partial artifacts on failure.
- **Stage 5 → 6:** implementation branch builds and its own tests pass; QA artifacts were treated read-only (no Stage 1 mutation).
- **Stage 6 → 7:** code-review findings are resolved or explicitly deferred with justification; the diff is stable.
- **Stage 7 → 8:** `execution-report.md` exists with `Summary`, `Results`, `Requirements Drift Detector`, `Unresolved / follow-ups`, and an `Overall` verdict computed by the release rule.

---

## 4. Independence rule (Agent 2) and what "fresh context" means

- **Agent 2 = a fresh agent session/context** with no implementation chat history and no authority to rewrite Stage 1 acceptance criteria.
- Agent 2 may be a different model or person, but the hard requirement is **fresh context + read-only Stage 1 baseline + evidence-based verdict**.
- Agent 1 may implement; Agent 2 may review/QA. The same human may drive both sessions.
- "Fresh context" means: a new chat/session started for the review/QA work, pointed at the spec, tickets, diff/PR, and `docs/qa/<feature-slug>/` — not a continuation of the implementation session. Reusing the implementation transcript disqualifies the run.
- Agent 2 reads `acceptance-criteria.md` + `traceability.md` as the **frozen baseline** and `test-cases.md`/`qa-checklists.md` as the case list. It never generates or repairs Stage 1 artifacts and never invents criteria.
- Stage 2 writes **only** `execution-report.md`. Drift is classified against the frozen Stage 1 baseline; a drift regression on a `REQ`/`CRIT` source forces `FAIL`.

---

## 5. `/to-qa` handoff contract

Links: [`skills/to-qa/SKILL.md`](../../skills/to-qa/SKILL.md), and the decided tickets in `.scratch/wayfinder-to-qa/issues/` (01–04, 06).

### Generate boundary (Stage 4, Agent 1)

- Invocation: `/to-qa generate <feature-slug> [--grill <path|none>] [--spec <path>] [--tickets <path|dir>] [--force]`.
- Slug is required and must match `^[a-z0-9]+(?:-[a-z0-9]+)*$` (kebab-case). Missing/invalid slug => hard error; never guess from filenames/paths.
- Single QA source, no merge: grill preferred (`docs/grill/<feature-slug>.md` by default), else spec. Tickets are optional context only and are never an acceptance-criteria source.
- Source must carry `## Requirements`, `## Critical points`, `## Suspicion points` with stable `REQ/CRIT/SUSP-<n>` items. Hard-error on missing/malformed input; no partial QA files.
- Produces the 5 frozen Stage 1 artifacts. Does **not** create `execution-report.md`.
- Idempotency: existing `docs/qa/<feature-slug>/` is refused unless `--force`; with `--force`, regenerate only the 5 Stage 1 files and leave any existing `execution-report.md` untouched (warning that it may no longer match).

### Execute after build (Stage 7, Agent 2)

- Invocation: `/to-qa execute <feature-slug> [--qa-dir <path>] [--force]`.
- Requires all 5 frozen Stage 1 artifacts; hard-error otherwise. Never generates/repairs Stage 1.
- Walks `test-cases.md` in listed order, captures evidence under `docs/qa/<feature-slug>/evidence/`, records Pass/Fail/Blocked/Not Tested with severity on Fail.
- Writes only `execution-report.md` (re-run replaces the whole report with `--force`).

### Frozen Stage 1 rule

- Stage 1 artifacts are the baseline. Stage 2 never mutates them (no ticking checkboxes, no rewriting criteria/expected). All results/evidence go in `execution-report.md` by ID reference.
- Agent 2 has no authority to rewrite Stage 1 acceptance criteria. If the implementation diverges from a criterion, that is recorded as drift/failure, not as a criteria edit.

### Drift / execution-report ownership

- Drift baseline lives in frozen Stage 1: each `traceability.md` row carries the source `Statement` and `Acceptance (Pass when)`.
- Stage 2 populates `## Requirements Drift Detector` in `execution-report.md`, classifying each source ID as `preserved` / `omitted` / `weakened` / `misunderstood` / `silently changed`.
- Release rule: `FAIL` > `BLOCKED` > `INCOMPLETE` > `PASS`. Drift on `REQ`/`CRIT` => `FAIL`; drift on `SUSP` => note + follow-up, not `FAIL`.
- `/code-review-and-quality` (code quality) and `/to-qa` (product/requirements acceptance) are independent. Neither substitutes for the other.

---

## 6. Per-agent wiring notes

### Command Code (concrete)

Skills load from `.agents/skills` / `.commandcode/skills` per repo conventions (`/setup-matt-pocock-skills`). Invoke by slash name in chat:

```
/grill-with-docs        (or /grill-me)
/to-spec
/to-tickets
/to-qa generate <feature-slug> [--grill <path>] [--spec <path>] [--tickets <path|dir>] [--force]
/implement-spec
/code-review-and-quality
/to-qa execute <feature-slug> [--qa-dir <path>] [--force]
```

Agent 2 runs as a **new Command Code chat/session** pointed at the spec, tickets, diff/PR, and `docs/qa/<feature-slug>/`. Do not continue the implementation chat.

### Codex (concrete-but-generic)

Codex is a supported host (`.codex/skills`, `~/.codex/AGENTS.md`, hooks in `~/.codex/hooks.json`, MCP servers in `~/.codex/config.toml`). Run the same skill names and sequence in a Codex session with this repo's skills installed. Relevant in-repo wiring: Codex hooks require trust (open `/hooks` and approve) before they fire; MCP servers are declared in `config.toml` (`[mcp_servers.*]`), not JSON. No guessed Codex UI/config beyond these repo-documented surfaces.

### Claude Code (concrete-but-generic)

Claude Code ships `.claude/skills` and slash-skill conventions. Run the same chain and invoke the same slash skills. Capabilities come from hooks and `CLAUDE.md`/`RTK.md`. No guessed project settings beyond repo contents.

### Pi Agent (generic, honest)

The repo has `.pi` artifacts and `AGENTS.md`, and README lists Pi as a host, but there is no Pi-specific invocation config in this workflow. Run the same chain in a **fresh Pi session** with equivalent skills loaded; use the repo's `AGENTS.md`/skill files. Do not invent Pi commands or config keys. Pi has no hook system (it uses a TypeScript extension API); extensions live in `~/.pi/agent/extensions/`.

### Grill step naming

Prefer `/grill-with-docs` (or `/grill-me`). Mention `/grill-with-ui` only as an **external alias if installed** — it is not present in this repo.

---

## 7. Failure / loopbacks

- **Spec gap found during ticketing or implementation:** return to Stage 1/2 — re-grill (`/grill-with-docs` or `/grill-me`) or revise the spec (`/to-spec`), then re-ticket (`/to-tickets`). Do not patch acceptance criteria downstream.
- **QA drift or a `Fail` in Stage 7:** map the failing `Source IDs` to tickets/fixes, implement the fix, then re-run `/to-qa execute <feature-slug> --force`. Drift regressions on `REQ`/`CRIT` keep the verdict at `FAIL` until resolved.
- **`Blocked` case:** unblock the dependency (env/access/data/upstream ticket), then re-run execute with `--force`.
- **`Not Tested` case:** provide the missing capability (env/data) or record it as an explicit follow-up; do not silently drop it.
- **Code-review failure in Stage 6:** fix in an implementer pass, then re-run `/code-review-and-quality`.
- **Stage 1 baseline cannot change** to make a failure pass. If a criterion is genuinely wrong, that is a new discovery: re-grill, re-generate Stage 1 with `--force` (warning that the prior execution report may no longer match), and re-run QA.

---

## 8. Out of scope / follow-ups

- Editing upstream skills to emit the QA contract (`grill-with-ui`/`grill-me` structured grill output, `to-spec` template sections, `to-tickets`/`implement-spec` handoff fields). Out of scope for this effort; becomes a fresh follow-up once the QA-input contract is decided.
- Machine-readable QA index (JSON/YAML) alongside the markdown for tooling/CI consumption — only if the markdown contract proves awkward.
- Triage/label integration for QA failures (how failures feed back into the issue tracker).
- Monorepo / multi-package feature-slug ownership.
- A lightweight `/qa-verify` alias once the skill stabilizes.

---

## Required skill cross-links

- `/grill-with-docs` (or `/grill-me`; `/grill-with-ui` only as an external alias if installed)
- `/to-spec`
- `/to-tickets`
- `/to-qa`
- `/implement-spec`
- `/code-review-and-quality`

## Related: verified-agent-loop bundle

The verified-agent-loop bundle ([`docs/specs/verified-agent-loop.md`](../specs/verified-agent-loop.md))
provides a phase-gated "done" contract (invariants P1–P5: Verification-First, User-Centric
Simulation, Adversarial Grading, Safety Gatekeeping, Deterministic Error Correction) via
`/verified-agent-loop` and `/verify`. It can be used alongside this workflow for proof/gating;
it does not replace the Stage 1–8 chain or `/to-qa`.
