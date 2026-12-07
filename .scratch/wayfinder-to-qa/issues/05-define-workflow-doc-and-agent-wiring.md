# 05: Define workflow doc and per-agent wiring notes

**Type:** grilling
**Status:** resolved
**Claimed by:** commandcode (2026-12-07)
**Blocked by:** 01, 04

## Question

What does `docs/workflows/idea-to-verified-product.md` contain, and how does it instruct Codex, Claude, Command Code, and Pi Agent to run the chain? Decide the canonical workflow stages/roles (Human+Agent 1 discovery, planning, QA prep, implementation, independent code review, independent acceptance QA, delivery), the artifact handoffs between them, the "independent Agent 2" rule in practical terms, and the per-agent invocation/wiring notes that can be justified from this repo's conventions (no guessed product-specific config formats). The decision must be concrete enough to draft the doc in one pass.

## Answer

**Decision (locked, user accepted Q1-Q3):** artifact-driven 8-stage chain; fresh-context Agent 2 independence rule; per-agent notes only where repo-justified; fixed doc structure for one-pass draft.

### Canonical stages / handoffs

| Stage | Role | Input | Output (handoff) | Gate |
|---|---|---|---|---|
| 1. Discovery | Human + Agent 1 (HITL) | idea/problem | grill notes / decided requirements (`docs/grill/<feature-slug>.md` when used) | human confirms shared understanding |
| 2. Planning/spec | Agent 1 | grill/requirements | spec (issue tracker or agreed spec path) | spec published |
| 3. Ticketing | Agent 1 | spec | ticket set with blockers/frontier | tickets published |
| 4. QA prep | Agent 1 | `<feature-slug>` + QA source (grill preferred, else spec) + tickets optional context | frozen `docs/qa/<feature-slug>/` Stage 1 artifacts: `qa-strategy.md`, `acceptance-criteria.md`, `qa-checklists.md`, `test-cases.md`, `traceability.md` | `/to-qa generate` passes contract; Stage 1 baseline frozen |
| 5. Implementation | Agent 1 | tickets/spec + QA artifacts (read-only) | code + tests on integration branch/PR | tests/checks pass; no acceptance-criteria edits |
| 6. Independent code review | Agent 2 (independent) | diff/PR + spec/tickets | review findings/fixes | review issues resolved |
| 7. Independent acceptance QA | Agent 2 (independent) | frozen QA artifacts + built product/evidence | `docs/qa/<feature-slug>/execution-report.md` (results + drift + recommendation) | `/to-qa` release rule (FAIL > BLOCKED > INCOMPLETE > PASS; REQ/CRIT drift => FAIL) |
| 8. Delivery | Human + Agent 1/2 | passing report/review | merged/released/verdict recorded | human accepts release |

### Independence rule (Agent 2)

- “Agent 2” = a fresh agent session/context with no implementation chat history and no authority to rewrite Stage 1 acceptance criteria.
- Agent 2 may be a different model/person, but the hard requirement is fresh context + read-only Stage 1 baseline + evidence-based verdict.
- Agent 1 may implement; Agent 2 may review/QA. The same human may drive both sessions.

### Per-agent wiring notes (repo-justified)

- **Command Code (concrete).** Invoke skills by slash name in chat: `/grill-me` or `/grill-with-docs`, `/to-spec`, `/to-tickets`, `/to-qa generate <feature-slug> ...`, `/implement-spec`, `/code-review-and-quality`, `/to-qa execute <feature-slug>`. Skills load from `.agents/skills` / `.commandcode/skills` per repo conventions (`setup-matt-pocock-skills`). Run Agent 2 as a new Command Code chat/session pointed at the spec, tickets, diff/PR, and `docs/qa/<feature-slug>/`.
- **Codex (concrete-but-generic).** Repo ships Codex artifacts (`.codex/skills`, AGENTS/rules/hooks notes) and Codex is a supported host. Doc says: run the same skill names/sequence in a Codex session with this repo’s skills installed; mention only in-repo Codex config/hooks when relevant. No guessed Codex UI/config.
- **Claude Code (concrete-but-generic).** Repo ships `.claude/skills` and slash-skill conventions. Doc gives the same chain and Claude slash-skill invocation; no guessed project settings beyond repo contents.
- **Pi Agent (generic, honest).** Repo has `.pi` artifacts/AGENTS and README lists Pi as a host, but no Pi-specific invocation config in this workflow. Doc says: run the same chain in a fresh Pi session with equivalent skills loaded; use repo AGENTS/skill files. Explicitly do not invent Pi commands/config keys.

Grill step naming: prefer `/grill-with-docs` (or `/grill-me`); mention `/grill-with-ui` only as an external alias if installed (not present in this repo).

### Workflow doc structure (`docs/workflows/idea-to-verified-product.md`)

1. Purpose + scope (planning/execution chain; not a new runtime/config system).
2. Artifact chain (`Idea -> Requirements -> Specification -> Tickets -> Code -> Tests -> Verified Product`) with owners.
3. Canonical stages table (above) + entry/exit criteria.
4. Independence rule (Agent 2) and what “fresh context” means.
5. `/to-qa` handoff contract (generate boundary, execute after build, frozen Stage 1 rule, drift/execution-report ownership) with links to decided `/to-qa` map/tickets.
6. Per-agent wiring notes (Command Code, Codex, Claude Code, Pi Agent) with exact command examples only where justified.
7. Failure/loopbacks (spec gap -> grill/spec; QA drift/fail -> ticket/fix -> rerun execute; review fail -> fix -> rerun review).
8. Out of scope / follow-ups (upstream skill edits, CI JSON index, triage integration).

Required cross-links: `/grill-with-docs` or `/grill-me` (mention `/grill-with-ui` as external alias), `/to-spec`, `/to-tickets`, `/to-qa`, `/implement-spec`, `/code-review-and-quality`.
