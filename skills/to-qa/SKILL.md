---
name: to-qa
description: "Generate frozen, requirements-traceable QA artifacts for a feature slug from a grill/spec QA source (Stage 1), then execute them independently and write a release recommendation with a Requirements Drift Detector report (Stage 2)."
disable-model-invocation: true
---

# To QA

`/to-qa` is one skill with two explicit phases:

- **Generate** (`/to-qa generate <feature-slug> ...`): Stage 1. Reads a single QA source (grill preferred, else spec) carrying `## Requirements`, `## Critical points`, `## Suspicion points` with stable `REQ/CRIT/SUSP-<n>` items, and writes 5 frozen QA artifacts under `docs/qa/<feature-slug>/`.
- **Execute** (`/to-qa execute <feature-slug> ...`): Stage 2. Reads the frozen Stage 1 artifacts, walks the test cases, captures evidence, and writes only `execution-report.md` (results + drift + release recommendation).

`/to-qa` is **product/requirements acceptance** QA. It is independent of `/code-review-and-quality` (code quality). Stage 2 never mutates Stage 1 artifacts and never rewrites acceptance criteria.

## When to Use

- After a feature's requirements/critical/suspicion points are decided (grill or spec) and tickets exist (optional context).
- Before release, to produce an evidence-based acceptance verdict and detect requirements drift.
- When you need a traceable matrix from source IDs (`REQ-*`/`CRIT-*`/`SUSP-*`) to checklists (`CHK-*`) and test cases (`TC-*`).

## Invocation

```
/to-qa generate <feature-slug> [--grill <path|none>] [--spec <path>] [--tickets <path|dir>] [--force]
/to-qa execute <feature-slug> [--qa-dir <path>] [--force]
```

- `<feature-slug>` is **required** and must match `^[a-z0-9]+(?:-[a-z0-9]+)*$` (kebab-case). It names the QA folder `docs/qa/<feature-slug>/`. Missing/invalid slug => hard error; never guess from filenames/paths.
- Default paths:
  - grill file (when used): `docs/grill/<feature-slug>.md`
  - spec: `.scratch/<feature-slug>/spec.md`
  - tickets: `.scratch/<feature-slug>/issues/` (optional; used only when present)
  - qa dir (execute): `docs/qa/<feature-slug>/`

## Input contract (QA source)

Stage 1 reads **exactly one** QA source containing these three headings:

- `## Requirements`
- `## Critical points`
- `## Suspicion points`

Source selection (single source, no merge, no precedence blending):

1. If `--grill` is a path, use it.
2. Else if `--grill none`, skip grill.
3. Else if default grill file exists, use it.
4. Else use spec (`--spec` or default spec path).

Sections in a non-selected source are ignored. Tickets are never an acceptance-criteria source and are never merged into the QA source.

### ID / item shape

- Valid IDs: `REQ-<n>`, `CRIT-<n>`, `SUSP-<n>` where `<n>` is a positive integer (`REQ-1`, `CRIT-2`, `SUSP-10`).
- Each traced item is a markdown list item: `- REQ-1: <statement>` (`*` also allowed).
- The ID is the first token after the list marker; `:` separates ID and statement; statement is required.
- IDs are unique within their category section. Prefix keeps categories unambiguous. IDs are stable once assigned/referenced; renumbering/removal is drift.
- Indented sub-bullets under an item are notes/context (not traced items).
- Conscious-empty exception (any category): `- SUSP-1: None identified — <reason>` (reason required). This is a traced item, not a missing item.

### Hard-error / blocker behavior (generate)

Generate writes **no** QA files on validation error (no partial `docs/qa/<feature-slug>/` output). Errors (all blocking):

- missing source file;
- missing any required heading;
- category with no valid traced item;
- malformed ID/prefix/number;
- missing colon/statement;
- duplicate ID within a category;
- item under wrong category prefix;
- source item cannot be mapped to an observable pass condition (error must state the missing/ambiguous condition as an explicit question; do not guess);
- `--tickets` path given but missing/unreadable.

Error format: `QA input error (<source-path>): <heading or line N> - <problem>. Fix: <action>.`

### Minimum QA input template

```md
# <Feature> QA Input

## Requirements
- REQ-1: <user/system must ...>
- REQ-2: <...>

## Critical points
- CRIT-1: <must never go wrong ...>

## Suspicion points
- SUSP-1: <might be overlooked / misunderstood ...>
```

## Slug validation

`<feature-slug>` must match `^[a-z0-9]+(?:-[a-z0-9]+)*$`. On failure, hard-error: `QA input error: feature slug "<slug>" is invalid. Fix: use kebab-case lowercase (e.g. "checkout-flow").`

## Generate phase (Stage 1)

### Trigger

Runs only by explicit invocation. No implicit trigger.

### Procedure

1. Validate slug.
2. Resolve QA source per Input contract (single source). Resolve spec/tickets paths (defaults or overrides).
3. Read and validate the QA source: headings, IDs, items, uniqueness, statements. If `--tickets` provided or default exists, read tickets (optional context; hard-error if path given but missing/unreadable).
4. For every source item, map to observable acceptance: each must have a concrete `Pass when` and `Verify by` refs (`TC-*`/`CHK-*`). If any item cannot be mapped to an observable pass condition, hard-error (no partial output).
5. Idempotency check on `docs/qa/<feature-slug>/` (see below).
6. Generate the 5 Stage 1 artifacts atomically (write temp then replace/move). Do **not** create `execution-report.md`.
7. Print summary of created files and coverage counts.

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
- The agent may add derived checklist/TC items, but must not invent new source IDs, must not rewrite source statements, and every derived item must reference at least one existing source ID.
- Empty checklist section allowed only as `- None — <reason>` (reason required).

### Traceability matrix and drift baseline

- `traceability.md` is the coverage matrix (one row per source ID; no orphan CHK/TC IDs).
- Drift baseline lives in frozen Stage 1 artifacts: each traceability row carries the source `Statement` and `Acceptance (Pass when)` copied/aligned with `acceptance-criteria.md` (original decision/expected). Stage 2 creates `execution-report.md` and populates `## Requirements Drift Detector` from this baseline; Stage 1 never writes execution results.

### Idempotency

- If `docs/qa/<feature-slug>/` already exists: refuse unless `--force` is passed.
- With `--force`: regenerate only the 5 Stage 1 files atomically. Leave any existing `execution-report.md` untouched but print a warning that it may no longer match regenerated Stage 1 artifacts.

### Hard-error, no partial output

On any validation error, no QA files are written and no partial `docs/qa/<feature-slug>/` directory is created. Write atomically (temp then move/replace) so a failure leaves prior state intact.

## Execute phase (Stage 2)

### Invocation

`/to-qa execute <feature-slug> [--qa-dir <path>] [--force]`.

Default qa dir: `docs/qa/<feature-slug>/`.

### Preconditions (hard-error)

Hard-error (no `execution-report.md` written) if any of the 5 frozen Stage 1 artifacts is missing or unparseable:

`QA execution error (<qa-dir>): <artifact> - <problem>. Fix: <action>.`

Stage 2 never generates/repairs Stage 1 and never invents criteria. It reads `acceptance-criteria.md` + `traceability.md` as the frozen baseline and `test-cases.md`/`qa-checklists.md` as the case list.

### Re-run / idempotency

- If `execution-report.md` exists: refuse unless `--force`.
- `--force`: overwrite the whole report (warn that the prior run is replaced). No append/merge mode in v1; an interrupted run is re-run with `--force`.

### Execution flow (in order)

1. Validate preconditions.
2. Walk `test-cases.md` in listed order (TC-1..TC-n). For each case: perform the steps (run available commands/tests, inspect code/UI, manual checks as needed), capture evidence, record the result.
3. Coverage check: every source ID (REQ/CRIT/SUSP) must have >=1 TC result and every CHK must be covered. Gaps become `Not Tested` rows or `Unresolved / follow-ups` entries — never invented criteria.
4. Evaluate drift per source ID (see Drift detector).
5. Write `execution-report.md` atomically. Create `docs/qa/<feature-slug>/evidence/` as needed for heavy artifacts.

### Per-case result contract (Results table)

Columns: `| ID | Source IDs | Result | Expected | Actual | Evidence | Severity | Related ticket | Recommended fix |`

- `ID`: TC-* (one row per test case; a case that exercises multiple checks still one row, but Source IDs lists all).
- `Source IDs`: comma-separated REQ/CRIT/SUSP covered.
- `Result`: `Pass` | `Fail` | `Blocked` | `Not Tested`.
  - `Pass`: observed behavior matches `Expected`.
  - `Fail`: observed behavior contradicts `Expected`.
  - `Blocked`: case cannot run because a precondition/dependency is unmet (missing env, access, data, upstream ticket).
  - `Not Tested`: case could not be executed in this environment but is not blocked by a hard dependency.
- `Expected`: copied from the test case / acceptance criteria (frozen text; do not rewrite).
- `Actual`: what was observed (concise).
- `Evidence`: short reference — relative path, `file:line`, `command (exit N)`, or <=3-line inline snippet. Heavy artifacts (screenshots, full logs, dumps) stored under `docs/qa/<feature-slug>/evidence/` and referenced by relative path. No binaries in markdown.
- `Severity`: required on `Fail` (`Critical`/`High`/`Medium`/`Low`), `-` otherwise.
  - `Critical`: blocks release — data loss, security, broken core flow.
  - `High`: major feature broken.
  - `Medium`: degraded/incorrect but workaround exists.
  - `Low`: cosmetic/minor.
  - Guidance: a failing `CRIT-*` source is at least `High`; a failing `SUSP-*` is at least `Medium`. Agent sets final value and justifies in `Recommended fix`.
- `Related ticket`: ticket id/title from traceability Notes or `--tickets` input; `-` if none.
- `Recommended fix`: required on `Fail`/`Blocked`/`Not Tested` (concrete next step / unblock action / what's needed to test); `-` on `Pass`.

### Failure -> requirement/ticket mapping

- A `Fail` row's `Source IDs` already names the affected REQ/CRIT/SUSP; the drift detector then classifies the source ID. `Related ticket` carries the upstream ticket when known.
- `Unresolved / follow-ups` aggregates all non-Pass rows' recommended fixes (deduplicated) plus any coverage gaps.

### Release recommendation rule (Summary.Overall)

Precedence: `FAIL` > `BLOCKED` > `INCOMPLETE` > `PASS`.

- `FAIL`: any `Fail` case, or any drift regression (omitted/weakened/misunderstood/silently changed) on a `REQ` or `CRIT` source.
- `BLOCKED`: no `Fail`, but >=1 `Blocked` case.
- `INCOMPLETE`: no `Fail`/`Blocked`, but >=1 `Not Tested` case.
- `PASS`: all cases `Pass` and all drift statuses `preserved`.
- Drift regressions on `SUSP` sources alone do not force `FAIL`; they surface as notes and may downgrade to `INCOMPLETE`-level follow-up.

### Requirements Drift Detector

Baseline per source ID = frozen Stage 1 `acceptance-criteria.md` (`Original decision` = source statement; `Expected` = `Pass when`) cross-checked with `traceability.md`. `Implemented/tested evidence` = the execution evidence for that source ID (TC results + observed behavior).

Columns: `| Source ID | Original decision | Expected | Implemented/tested evidence | Status | Notes |`

Statuses:

- `preserved`: implementation and tests align with the original decision/expected; no deviation.
- `omitted`: the source point is not addressed at all in implementation or tests.
- `weakened`: addressed, but the pass condition/evidence is less strict than original (fewer checks, looser bounds, partial coverage).
- `misunderstood`: implemented/tested against a different interpretation than the original decision.
- `silently changed`: implementation differs from the original decision with no recorded decision/ADR acknowledging the change.

Rules:

- Agent must cite evidence in `Implemented/tested evidence` and `Notes`.
- When uncertain, mark `misunderstood` with a note rather than `preserved`.
- Conscious-empty `SUSP-n: None identified — <reason>` rows are `preserved` with note `N/A — <reason>` (no drift expected).
- Drift on `REQ`/`CRIT` -> forces overall `FAIL`. Drift on `SUSP` -> note + follow-up, not FAIL.

### Constraints

- Stage 2 writes only `execution-report.md`; never mutates Stage 1 files (no ticking checkboxes, no rewriting criteria/expected). All results by ID reference.
- No new test-runner tooling: execute uses available commands/tests/manual checks as evidence.

## Artifact templates (Stage 1 frozen + Stage 2 owned)

### `qa-strategy.md`

```md
# QA Strategy: <feature-slug>

## Source
- QA source: <path>
- Spec: <path|n/a>
- Tickets: <path|n/a>
- Generated: <YYYY-MM-DD>

## Scope
- In scope: ...
- Out of scope: ...

## Risks and focus
- Critical points: <CRIT-n list / summary>
- Suspicion points: <SUSP-n list / summary>

## Environment / assumptions
- ...

## Gate
- Stage 1 artifacts are frozen. Stage 2 records results only in execution-report.md.
```

### `acceptance-criteria.md`

```md
# Acceptance Criteria: <feature-slug>

## Requirements
### REQ-1: <statement>
- Pass when: <observable condition>
- Verify by: <TC-n / CHK-*-n>
- Notes: <optional>

## Critical points
### CRIT-1: <statement>
- Pass when: <observable condition>
- Verify by: <TC-n / CHK-*-n>

## Suspicion points
### SUSP-1: <statement or "None identified — reason">
- Pass when: <observable condition or N/A reason>
- Verify by: <TC-n / CHK-*-n | N/A>
```

Required: one subsection per source item from the QA input, grouped under the matching category heading.

### `qa-checklists.md`

```md
# QA Checklists: <feature-slug>

## Functional
- CHK-FUNC-1 (REQ-1): <check>

## Edge
- CHK-EDGE-1 (REQ-1): <check>

## Security
- CHK-SEC-1 (CRIT-1): <check>

## Integration
- CHK-INT-1 (REQ-1): <check>

## Regression
- CHK-REG-1 (REQ-1): <check>
```

Required: all 5 section headings present. Items are list lines with stable `CHK-*` ID and source ID(s) in parens. No checkboxes. Checklist item IDs: `CHK-FUNC-<n>`, `CHK-EDGE-<n>`, `CHK-SEC-<n>`, `CHK-INT-<n>`, `CHK-REG-<n>`.

### `test-cases.md`

```md
# Test Cases: <feature-slug>

## TC-1: <title>
- Covers: REQ-1, CRIT-1
- Type: functional|edge|security|integration|regression
- Preconditions: ...
- Steps:
  1. ...
- Expected: ...
- Evidence to capture: ...
```

Required per case: `Covers`, `Type`, `Preconditions`, `Steps`, `Expected`, `Evidence to capture`. Test case IDs: `TC-<n>`.

### `traceability.md`

```md
# Traceability: <feature-slug>

| Source ID | Statement | Acceptance (Pass when) | Checklist IDs | Test Case IDs | Notes |
|---|---|---|---|---|---|
| REQ-1 | ... | ... | CHK-FUNC-1 | TC-1 | |
| CRIT-1 | ... | ... | CHK-SEC-1 | TC-2 | |
| SUSP-1 | ... | ... | CHK-EDGE-1 | TC-3 | |
```

Required: one row per `REQ/CRIT/SUSP` source item. No orphan TC/CHK IDs (every CHK/TC must reference at least one source ID; every source must appear in >=1 CHK and >=1 TC or be marked `N/A` with reason).

### `execution-report.md` (Stage 2 owned)

```md
# QA Execution Report: <feature-slug>

## Summary
- Overall: PASS|FAIL|BLOCKED|INCOMPLETE
- Executed: <YYYY-MM-DD>
- Artifacts: docs/qa/<feature-slug>/

## Results
| ID | Source IDs | Result (Pass/Fail/Blocked/Not Tested) | Expected | Actual | Evidence | Severity | Related ticket | Recommended fix |
|---|---|---|---|---|---|---|---|---|
| TC-1 | REQ-1 | Pass | ... | ... | <path/log/screenshot ref> | - | - | - |

## Requirements Drift Detector
| Source ID | Original decision | Expected | Implemented/tested evidence | Status (preserved/omitted/weakened/misunderstood/silently changed) | Notes |
|---|---|---|---|---|---|
| REQ-1 | ... | ... | ... | preserved | ... |

## Unresolved / follow-ups
- ...
```

Required: `Summary`, `Results`, `Requirements Drift Detector`, `Unresolved / follow-ups`.

## Cross-cutting rules

- Source IDs (`REQ-*`/`CRIT-*`/`SUSP-*`) are the primary trace keys. No new `AC-*` namespace.
- Stage 2 never mutates Stage 1 files. All results/evidence go in `execution-report.md` by ID reference.
- Empty checklist section allowed only as `- None — <reason>` (reason required).
- Every `REQ/CRIT/SUSP` must appear in >=1 checklist item and >=1 test case, or be explicitly marked `N/A` with reason in `traceability.md`.
- No orphan checklist/test-case items: each must reference at least one source ID.

## Error formats

- Generate input: `QA input error (<source-path>): <heading or line N> - <problem>. Fix: <action>.`
- Generate slug: `QA input error: feature slug "<slug>" is invalid. Fix: use kebab-case lowercase (e.g. "checkout-flow").`
- Execute precondition: `QA execution error (<qa-dir>): <artifact> - <problem>. Fix: <action>.`

## Independence

`/code-review-and-quality` (code quality) and `/to-qa` (product/requirements acceptance) are independent. Preserve original intent; execution must not rewrite acceptance criteria. Agent 2 (independent, fresh context) runs execute against frozen Stage 1 artifacts with read-only baseline and evidence-based verdict.
