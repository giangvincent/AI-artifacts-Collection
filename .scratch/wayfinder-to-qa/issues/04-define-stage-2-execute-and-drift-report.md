# 04: Define Stage 2 execute behavior and Requirements Drift Detector report

**Type:** grilling
**Status:** resolved
**Claimed by:** commandcode (2026-12-07)
**Blocked by:** 02, 03

## Question

How does `/to-qa` Stage 2 (execute) behave, and what does the thin v1 Requirements Drift Detector report contain? Decide the execution preconditions (frozen Stage 1 artifacts), the per-case result contract (Pass/Fail/Blocked/Not Tested, expected, actual, evidence, related requirement, related ticket, severity, recommended fix), how evidence is captured, how failures map back to requirements/tickets, the release recommendation rule, and the exact drift-report shape (original decision -> expected -> implemented/tested evidence -> status: preserved/omitted/weakened/misunderstood/silently changed). The decision must be concrete enough to write the skill's Stage 2 procedure and report template.

## Answer

**Decision (locked):** execute is an agent-run checklist against frozen Stage 1 artifacts; results/evidence/drift all live in `execution-report.md`; no Stage 1 mutation.

### Invocation / preconditions
- Execute: `/to-qa execute <feature-slug> [--qa-dir <path>] [--force]`.
- Default qa dir: `docs/qa/<feature-slug>/`.
- Hard-error (no `execution-report.md` written) if any of the 5 frozen Stage 1 artifacts is missing or unparseable: `QA execution error (<qa-dir>): <artifact> - <problem>. Fix: <action>.`
- Stage 2 never generates/repairs Stage 1 and never invents criteria. It reads `acceptance-criteria.md` + `traceability.md` as the frozen baseline and `test-cases.md`/`qa-checklists.md` as the case list.

### Re-run / idempotency
- If `execution-report.md` exists: refuse unless `--force`.
- `--force`: overwrite the whole report (warn that the prior run is replaced). No append/merge mode in v1; an interrupted run is re-run with `--force`.

### Execution flow (in order)
1. Validate preconditions (above).
2. Walk `test-cases.md` in listed order (TC-1..TC-n). For each case: perform the steps (run available commands/tests, inspect code/UI, manual checks as needed), capture evidence, record the result.
3. Coverage check: every source ID (REQ/CRIT/SUSP) must have ≥1 TC result and every CHK must be covered. Gaps become `Not Tested` rows or `Unresolved / follow-ups` entries — never invented criteria.
4. Evaluate drift per source ID (see Drift detector).
5. Write `execution-report.md` atomically.

### Per-case result contract (Results table)
Columns (from ticket 02, semantics locked here):
`| ID | Source IDs | Result | Expected | Actual | Evidence | Severity | Related ticket | Recommended fix |`

- `ID`: TC-* (one row per test case; a case that exercises multiple checks still one row, but Source IDs lists all).
- `Source IDs`: comma-separated REQ/CRIT/SUSP covered.
- `Result`: `Pass` | `Fail` | `Blocked` | `Not Tested`.
  - `Pass`: observed behavior matches `Expected`.
  - `Fail`: observed behavior contradicts `Expected`.
  - `Blocked`: case cannot run because a precondition/dependency is unmet (missing env, access, data, upstream ticket).
  - `Not Tested`: case could not be executed in this environment but is not blocked by a hard dependency (e.g., no suitable runner, out-of-reach system).
- `Expected`: copied from the test case / acceptance criteria (frozen text; do not rewrite).
- `Actual`: what was observed (concise).
- `Evidence`: short reference — relative path, `file:line`, `command (exit N)`, or ≤3-line inline snippet. Heavy artifacts (screenshots, full logs, dumps) stored under `docs/qa/<feature-slug>/evidence/` (created by execute) and referenced by relative path. No binaries in markdown.
- `Severity`: required on `Fail` (`Critical`/`High`/`Medium`/`Low`), `-` otherwise.
  - `Critical`: blocks release — data loss, security, broken core flow.
  - `High`: major feature broken.
  - `Medium`: degraded/incorrect but workaround exists.
  - `Low`: cosmetic/minor.
  - Guidance: a failing `CRIT-*` source is at least `High`; a failing `SUSP-*` is at least `Medium`. Agent sets final value and justifies in `Recommended fix`.
- `Related ticket`: ticket id/title from traceability Notes or `--tickets` input; `-` if none.
- `Recommended fix`: required on `Fail`/`Blocked`/`Not Tested` (concrete next step / unblock action / what's needed to test); `-` on `Pass`.

### Failure → requirement/ticket mapping
- A `Fail` row's `Source IDs` already names the affected REQ/CRIT/SUSP; the drift detector then classifies the source ID. `Related ticket` carries the upstream ticket when known.
- `Unresolved / follow-ups` aggregates all non-Pass rows' recommended fixes (deduplicated) plus any coverage gaps.

### Release recommendation rule (Summary.Overall)
Precedence: `FAIL` > `BLOCKED` > `INCOMPLETE` > `PASS`.
- `FAIL`: any `Fail` case, or any drift regression (omitted/weakened/misunderstood/silently changed) on a `REQ` or `CRIT` source.
- `BLOCKED`: no `Fail`, but ≥1 `Blocked` case.
- `INCOMPLETE`: no `Fail`/`Blocked`, but ≥1 `Not Tested` case.
- `PASS`: all cases `Pass` and all drift statuses `preserved`.
Drift regressions on `SUSP` sources alone do not force `FAIL`; they surface as notes and may downgrade to `INCOMPLETE`-level follow-up.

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
- Drift on `REQ`/`CRIT` → forces overall `FAIL` (see release rule). Drift on `SUSP` → note + follow-up, not FAIL.

### Constraints carried forward
- Stage 2 writes only `execution-report.md`; never mutates Stage 1 files (no ticking checkboxes, no rewriting criteria/expected). All results by ID reference.
- No new test-runner tooling: execute uses available commands/tests/manual checks as evidence.
