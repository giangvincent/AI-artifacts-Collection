# 03: Define Stage 1 generate behavior for /to-qa

**Type:** grilling
**Status:** resolved
**Claimed by:** commandcode (2026-04-07)
**Blocked by:** 01, 02

## Question

How does `/to-qa` Stage 1 (generate) behave? Decide the trigger/arguments, how it derives a feature slug, how it reads grill/spec/tickets, how it turns Requirements/Critical points/Suspicion points into acceptance criteria and test cases (including the mapping rules), how it produces the traceability matrix and drift-detection baseline, what it does when inputs conflict or are incomplete, and the idempotency rule (overwrite/merge/refuse when `docs/qa/<feature-slug>/` already exists). The decision must be concrete enough to write the skill's Stage 1 procedure.

## Answer

**Decision (locked):** explicit generate command; strict slug; single-source QA input per ticket 01; coverage-driven mapping; frozen baseline in Stage 1 artifacts; hard-block on ambiguity; safe idempotency.

### Trigger / arguments

- Stage 1 runs only by explicit invocation (no implicit trigger):
  - `/to-qa generate <feature-slug> [--grill <path|none>] [--spec <path>] [--tickets <path|dir>] [--force]`
- `<feature-slug>` is required and must match `^[a-z0-9]+(?:-[a-z0-9]+)*$`. Missing/invalid slug => hard error (no guessing from filenames/paths).
- `--force` controls overwrite behavior (see Idempotency).

### Input resolution

- Resolve QA source per [Define QA input contract and traceability IDs](01-define-qa-input-contract-and-traceability-ids.md): single selected source (grill preferred, `--grill none` forces spec-only), no merge/no precedence blending. Selected source must contain `## Requirements`, `## Critical points`, `## Suspicion points`.
- Read tickets only when `--tickets` is provided or default `.scratch/<feature-slug>/issues/` exists. Tickets are optional traceability context (e.g. related-ticket hints in traceability notes); they are never an acceptance-criteria source and are never merged into the QA source.
- Default paths follow ticket 01 (`docs/grill/<feature-slug>.md`, `.scratch/<feature-slug>/spec.md`, `.scratch/<feature-slug>/issues/`).

### Outputs

- On success, create `docs/qa/<feature-slug>/` with the 5 Stage 1 artifacts defined by [Define /to-qa artifact set and document templates](02-define-to-qa-artifact-set-and-templates.md): `qa-strategy.md`, `acceptance-criteria.md`, `qa-checklists.md`, `test-cases.md`, `traceability.md`.
- Stage 1 does **not** create `execution-report.md` (Stage 2 owns it).

### Mapping rules (source -> QA artifacts)

- For every source item (`REQ-*`, `CRIT-*`, `SUSP-*`) generate:
  1. one acceptance-criteria subsection keyed by that source ID with concrete observable `Pass when` and `Verify by` refs (`TC-*` / `CHK-*`);
  2. >=1 checklist item in the most relevant section (multiple sections allowed when risk warrants);
  3. >=1 test case whose `Covers` includes that source ID.
- Defaults by category:
  - `REQ`: functional checklist + TC; add edge checklist/TC when the statement implies bounds/states/errors.
  - `CRIT`: security/integration/functional checklist + TC as appropriate; include negative/failure-mode expected result where relevant.
  - `SUSP`: edge/regression checklist + TC that would expose the suspected miss/misunderstanding.
  - Conscious-empty `SUSP-n: None identified — <reason>`: carry reason through; `Pass when`/`Verify by` may be `N/A — reason` (still a traced row/item, not missing).
- Agent may add derived checklist/TC items, but must not invent new source IDs, must not rewrite source statements, and every derived item must reference at least one existing source ID.

### Traceability matrix and drift baseline

- `traceability.md` is the coverage matrix (one row per source ID; no orphan CHK/TC IDs) per ticket 02.
- Drift baseline lives in frozen Stage 1 artifacts: each traceability row carries the source `Statement` and `Acceptance (Pass when)` copied/aligned with `acceptance-criteria.md` (original decision/expected). Stage 2 creates `execution-report.md` and populates `## Requirements Drift Detector` from this baseline; Stage 1 never writes execution results.

### Conflicts / incomplete input / errors

- Hard-error, no QA files written (no partial `docs/qa/<feature-slug>/` output):
  - any ticket 01 input/ID/heading/statement validation error (use ticket 01 error format: `QA input error (<source-path>): <heading or line N> - <problem>. Fix: <action>.`);
  - source item cannot be mapped to an observable pass condition (error must state the missing/ambiguous condition as an explicit question; do not guess);
  - `--tickets` path given but missing/unreadable.
- No best-effort partial generation.

### Idempotency

- If `docs/qa/<feature-slug>/` already exists: refuse unless `--force` is passed.
- With `--force`: regenerate only the 5 Stage 1 files atomically (write temp then replace/move). Leave any existing `execution-report.md` untouched but print a warning that it may no longer match regenerated Stage 1 artifacts.
