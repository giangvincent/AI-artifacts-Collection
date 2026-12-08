## Decision

Locked the Deterministic Error Correction (P5) contract.

### Correction record
- Stored as a separate `correction-record.md` per correction, pointed from the envelope's Artifact bundle.
- Required fields:
  - Symptom: what failed.
  - Root cause: why.
  - Correction: what changed.
  - Guard/check: the deterministic check or structural guard that prevents recurrence, with a pointer.
  - (if structural guard) Why infeasible: why no executable check was feasible.

### Deterministic check preference order
1. Unit/regression test (preferred when a cheap local target exists).
2. Integration test.
3. Executable script/check.
4. Structural guard (smallest: type, assertion, schema, lint rule) — only when 1-3 are infeasible, with an explicit "why infeasible" record.

### Ban on prompt-only fixes
- Hard reject: a correction without a guard/check record is invalid. "Remember next time" alone is an explicit failure; Done is blocked until a guard/check record exists.

### Loop-back
- After recording, return to Prove (P1/P2) or to Build if code changed. Matches the phase loop locked in ticket #2.

### Composition
- P5 owns the correction-record schema and the prompt-only ban. It cites `pstack-tdd` and existing test workflows by name for deterministic correction checks, and cites P1 (proof) and `show-me-your-work` (trail) by pointer/name. Correction records are pointed from the envelope; `show-me-your-work` rows may point at correction records. No copied rules.

### Done impact
- Done requires that any correction has a correction record with a guard/check. A correction lacking one blocks Done with a named blocker pointer.