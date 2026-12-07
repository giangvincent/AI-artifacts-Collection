## Decision

Locked the Verification-First (P1) contract.

### Storage and granularity
- The proof record lives as a `## Proof record` section inside the shared artifact envelope (markdown, pointer-friendly; no pasted blobs). Raw evidence stays in files/pointers, not inlined.
- One entry per acceptance criterion and per changed-surface check, so each criterion carries its own evidence. A `/verify` run may add a one-line run header, but the rows are the contract.
- Status values: `pass`, `fail`, `blocked`. `blocked` requires `blocked_reason` and `unblock` (what is needed: env, access, data). `blocked` counts as not-pass for Done.

### Allowed evidence types (proof)
- Executable command or test run with captured output (command + exit/result).
- Screenshot / video / artifact pointer showing the observed behavior.
- Diff or commit-range pointer for the change under proof.
- Read-only state value that confirms the UI/behavior (e.g. selected item id).
- Manual observation is allowed only when labeled `manual` and is treated as the weakest evidence; it never satisfies a criterion that could be checked executably.

Non-proof proxies do not count: "compiled", "looks good", "I checked", file mtimes, cached output, self-reports.

### Canonical template (per entry)
```
### <criterion or changed-surface check>
- Check: <action/command or manual step>
- Observed result: <what actually happened, one line>
- Evidence: <pointer: path, SHA, file:line, screenshot, command output>
- Status: pass | fail | blocked
- (if blocked) Blocked reason: <...>
- (if blocked) Unblock: <...>
```

### Rejection rule
- Hard reject: any "done" claim without a proof record is invalid. `/verify` returns `fail` and names the missing proof. The phrases "compiled", "looks good", "I checked" (and unlabeled proxies) are explicit failures, not warnings.
- A criterion with no runnable check and no evidence cannot be marked pass.

### /verify scope (standalone skill)
- Owns the Prove phase: validates proof-record schema, runs/collects the checks it can (commands, tests, screenshot/artifact pointers), writes the proof record into the envelope, and returns pass/fail/blocked.
- Delegates deterministic-fix authoring to `pstack-tdd` and proof-standard judgment to `principle-prove-it-works`; it does not invent fixes or stand in for the judge.
- Failure triage and correction records belong to P5; `/verify` only reports.

### Composition
- `/verify` cites `principle-prove-it-works` (proof standard) and `show-me-your-work` (trail convention) by name, reads/applies them, and does not copy rule text. One `Relationship` line per referenced skill.
- `show-me-your-work` rows may point at proof-record entries as evidence; the proof record is the canonical proof artifact, the TSV is the decision trail.
- P1 owns only the proof-record schema and glue; existing skills keep their own rules.

### Done impact
- Done requires proof record with `pass` for every acceptance criterion; any `fail` or `blocked` entry blocks Done and surfaces a named blocker pointer.