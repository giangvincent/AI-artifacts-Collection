# 02: Define /to-qa artifact set and document templates

**Type:** grilling
**Status:** resolved
**Claimed by:** commandcode (2026-04-07)
**Blocked by:** 01

## Question

What files does `/to-qa` generate under `docs/qa/<feature-slug>/`, and what is the required structure of each? Decide the canonical artifact set (strategy, acceptance criteria, functional/edge/security/integration/regression checklists, test cases, requirements traceability, execution report/drift report) and whether any proposed files should be merged or dropped. For each kept artifact, define the minimum required sections/fields so the skill can ship templates/assets and Stage 2 can write results against Stage 1 without rewriting criteria.

## Answer

**Decision (locked):** 6-file canonical artifact set, Stage 1 frozen, drift section inside execution report.

### Canonical artifact set (`docs/qa/<feature-slug>/`)

| File | Owner | Mutability |
|---|---|---|
| `qa-strategy.md` | Stage 1 (generate) | Frozen after generation |
| `acceptance-criteria.md` | Stage 1 (generate) | Frozen after generation |
| `qa-checklists.md` | Stage 1 (generate) | Frozen after generation |
| `test-cases.md` | Stage 1 (generate) | Frozen after generation |
| `traceability.md` | Stage 1 (generate) | Frozen after generation |
| `execution-report.md` | Stage 2 (execute) | Only file Stage 2 writes |

Merges/drops:
- 5 checklist kinds merged into one `qa-checklists.md` with required sections (Functional, Edge, Security, Integration, Regression) — not 5 files.
- `strategy` and `acceptance-criteria` kept separate.
- Thin v1 Requirements Drift Detector is a required section inside `execution-report.md` (no separate `drift-report.md` in v1).

### Cross-cutting rules

- Source IDs from [Define QA input contract and traceability IDs](01-define-qa-input-contract-and-traceability-ids.md) are the primary trace keys: `REQ-*`, `CRIT-*`, `SUSP-*`. No new `AC-*` namespace.
- Checklist items use stable IDs: `CHK-FUNC-<n>`, `CHK-EDGE-<n>`, `CHK-SEC-<n>`, `CHK-INT-<n>`, `CHK-REG-<n>`. Test cases use `TC-<n>`.
- Every `REQ/CRIT/SUSP` must appear in >=1 checklist item and >=1 test case, or be explicitly marked `N/A` with reason in `traceability.md`.
- No orphan checklist/test-case items: each must reference at least one source ID.
- Stage 2 never mutates Stage 1 files (no ticking checkboxes, no rewriting criteria/expected text). All results/evidence go in `execution-report.md` by ID reference.
- Empty checklist section allowed only as `- None — <reason>` (reason required).

### Minimum templates / required structure

#### `qa-strategy.md` (frozen)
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

#### `acceptance-criteria.md` (frozen, keyed by source ID)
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

#### `qa-checklists.md` (frozen)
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
Required: all 5 section headings present. Items are list lines with stable `CHK-*` ID and source ID(s) in parens. No checkboxes.

#### `test-cases.md` (frozen)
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
Required per case: `Covers`, `Type`, `Preconditions`, `Steps`, `Expected`, `Evidence to capture`.

#### `traceability.md` (frozen)
```md
# Traceability: <feature-slug>

| Source ID | Statement | Acceptance (Pass when) | Checklist IDs | Test Case IDs | Notes |
|---|---|---|---|---|---|
| REQ-1 | ... | ... | CHK-FUNC-1 | TC-1 | |
| CRIT-1 | ... | ... | CHK-SEC-1 | TC-2 | |
| SUSP-1 | ... | ... | CHK-EDGE-1 | TC-3 | |
```
Required: one row per `REQ/CRIT/SUSP` source item. No orphan TC/CHK IDs.

#### `execution-report.md` (Stage 2 owned)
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
Required: `Summary`, `Results`, `Requirements Drift Detector`, `Unresolved / follow-ups`. Result semantics, severity values, evidence rules, and drift-evaluation behavior are defined by [Define Stage 2 execute behavior and Requirements Drift Detector report](04-define-stage-2-execute-and-drift-report.md).
