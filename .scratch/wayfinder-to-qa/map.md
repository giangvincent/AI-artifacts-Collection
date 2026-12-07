## Destination

A new `/to-qa` skill implemented in this repo (SKILL.md plus any templates/assets), ready to use, and a workflow definition (doc plus per-agent wiring notes) for Codex, Claude, Command Code, and Pi Agent that makes the idea-to-verified-product chain explicit.

## Notes

- Domain: agent-skills repo (`skills/`), workflow docs (`docs/`). Use the repo's existing skill conventions (frontmatter `name`/`description`/`disable-model-invocation`, optional `agents/openai.yaml`).
- Tracker for this map: local markdown under `.scratch/wayfinder-to-qa/`.
- Skills every session should consult: `grilling`, `domain-modeling`; also read `skills/to-spec/SKILL.md`, `skills/to-tickets/SKILL.md`, `skills/implement-spec/SKILL.md`, `skills/code-review-and-quality/SKILL.md`, `skills/grill-me/SKILL.md` for contract/shape context.
- Locked decisions (charting): `/to-qa` is one skill with two explicit phases (generate + execute). Drift detection is a v1 core (thin report/section). QA input accepts a grill file or spec sections carrying `## Requirements`, `## Critical points`, `## Suspicion points`; error if neither provides them. QA artifacts live per feature under `docs/qa/<feature-slug>/`. Execute is agent-executed checklist with Pass/Fail/Blocked/Not Tested + evidence (no new test-runner tooling). Workflow deliverable is `docs/workflows/idea-to-verified-product.md` with per-agent invocation sections (no new config files). Upstream skill edits are out of scope for this effort (see Out of scope).
- Standing preference: keep `/code-review-and-quality` (code quality) and `/to-qa` (product/requirements acceptance) independent. Preserve original intent; execution must not rewrite acceptance criteria.

## Decisions so far

<!-- the index: one line per closed ticket, enough to judge relevance, then zoom the link for the detail the ticket holds -->

- [Define QA input contract and traceability IDs](issues/01-define-qa-input-contract-and-traceability-ids.md): Slug-first `/to-qa generate|execute <feature-slug>`; single QA source (grill preferred, else spec) must contain `## Requirements/Critical points/Suspicion points` with stable `REQ/CRIT/SUSP-<n>` items; hard-error on missing/malformed input, no partial QA files.
- [Define /to-qa artifact set and document templates](issues/02-define-to-qa-artifact-set-and-templates.md): 6 files under `docs/qa/<feature-slug>/` (`qa-strategy`, `acceptance-criteria`, `qa-checklists`, `test-cases`, `traceability` frozen by Stage 1; `execution-report` Stage 2-owned with drift section). Source IDs are trace keys; no `AC-*` namespace; `CHK-*`/`TC-*` IDs; no Stage 1 mutation.
- [Define Stage 1 generate behavior for /to-qa](issues/03-define-stage-1-generate-behavior.md): Explicit `/to-qa generate <feature-slug> ... [--force]`; strict slug; single QA source per ticket 01; tickets optional context only. Generate 5 frozen Stage 1 artifacts (no execution-report) with 1:1 source coverage + derived checks referencing source IDs. Baseline in frozen acceptance/traceability; hard-error/no partial output on ambiguity; existing QA dir refused unless `--force` (regen Stage 1 only, warn on stale execution report).
- [Define Stage 2 execute behavior and Requirements Drift Detector report](issues/04-define-stage-2-execute-and-drift-report.md): Execute requires all 5 frozen Stage 1 artifacts (hard-error otherwise); walks TCs in order, captures evidence under `docs/qa/<slug>/evidence/`, records Pass/Fail/Blocked/Not Tested with severity on Fail; release rule FAIL > BLOCKED > INCOMPLETE > PASS (drift on REQ/CRIT forces FAIL); drift statuses preserved/omitted/weakened/misunderstood/silently changed per source ID against frozen Stage 1 baseline; Stage 2 writes only `execution-report.md`.
- [Define workflow doc and per-agent wiring notes](issues/05-define-workflow-doc-and-agent-wiring.md): Lock 8-stage artifact chain (discovery→delivery) with explicit handoffs/gates; Agent 2 = fresh context, no Stage 1 mutation, evidence-based verdict. Doc structure fixed for one-pass draft; per-agent notes concrete for Command Code, concrete-but-generic for Codex/Claude, honest/generic for Pi (no invented config); grill step names `/grill-with-docs` or `/grill-me` (`/grill-with-ui` only external alias).
- [Implement /to-qa skill and templates](issues/06-implement-to-qa-skill-and-templates.md): Added `skills/to-qa/SKILL.md` + `agents/openai.yaml`; skill defines generate+execute, input validation, frozen 5-artifact Stage 1, Stage 2 execution-report/drift contract, and embedded templates. Merged to integration branch `wayfinder/to-qa-workflow`.
- [Write idea-to-verified-product workflow doc](issues/07-write-idea-to-verified-product-workflow-doc.md): Added `docs/workflows/idea-to-verified-product.md` with locked 8-stage chain, Agent 2 independence rule, `/to-qa` handoff contract, per-agent wiring notes, loopbacks, and required cross-links. Merged to integration branch `wayfinder/to-qa-workflow`.

## Not yet specified

- Machine-readable QA index (JSON/YAML) alongside markdown for tooling/CI consumption; only if the markdown contract proves awkward.
- Triage/label integration for QA failures (how failures feed back into the issue tracker).
- How `/to-qa` behaves in monorepo/multi-package contexts (feature slug ownership).
- Whether to add a lightweight `/qa-verify` alias/command once the skill stabilizes.

## Out of scope

- [Editing upstream skills to emit the QA contract](issues/): `grill-with-ui` / `grill-me` structured grill output, `to-spec` template sections, `to-tickets`/`implement-spec` handoff fields. Out of scope for this effort (destination is `/to-qa` + workflow doc only). Becomes a fresh follow-up effort once the QA-input contract is decided; do not smuggle these edits into `/to-qa` implementation.
