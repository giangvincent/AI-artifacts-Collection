---
name: verify
description: "Owns the Prove phase of the verified-agent-loop: validates the proof-record schema, runs/collects checks against the real artifact, writes the proof record into the shared envelope, and returns pass/fail/blocked. Invoked as /verify."
disable-model-invocation: true
---

# Verify

`/verify` is the standalone action skill that owns the **Prove** phase of the verified-agent-loop. It is the single, repeatable action for proof collection: it validates the proof-record schema, runs and collects the checks it can (commands, tests, screenshot/artifact pointers), writes the proof record into the shared artifact envelope, and returns `pass` / `fail` / `blocked`.

`/verify` does not invent fixes and does not stand in for the judge. Deterministic-fix authoring is delegated to `pstack-tdd`; proof-standard judgment is delegated to `principle-prove-it-works`; failure triage and correction records belong to P5.

## When to Use

- During the Prove phase of a verified-agent-loop run, after Build has produced a candidate change + diff/commit-range pointer.
- Whenever proof must be (re)collected for an envelope's acceptance criteria and changed surface.
- To re-run proof collection after a Correct loop-back, before returning to Judge.

## Invocation

```
/verify [--envelope <path>] [--acceptance <path>] [--changed-surface <path>] [--diff <range|path>]
```

- `--envelope` points at the shared artifact envelope Markdown record (default: the envelope in the current working context). Missing envelope => hard error; never guess.
- Reads the envelope's Goal, Acceptance criteria, Changed surface, and Artifact bundle pointers.
- Writes the `## Proof record` section back into the same envelope (in place) and reports a run header line.

## Prove phase procedure

1. **Load** the envelope; extract Goal, Acceptance criteria (observable), Changed surface, and existing Artifact bundle pointers.
2. **Scope** the changed user-facing surface (P2): expand from the declared Changed surface to every user-facing surface/flow it touches; if none, record a "no user-facing surface changed" attestation instead of an empty map.
3. **Validate schema**: ensure every acceptance criterion and every changed-surface check has a proof-record entry slot; a criterion with no runnable check and no evidence cannot be marked `pass`.
4. **Run/collect checks**: execute commands/tests where a cheap local target exists; collect screenshot/video/artifact/state-value pointers for UI/behavior; capture command + exit/result. Manual observation is allowed only when labeled `manual` and is the weakest evidence; it never satisfies a criterion that could be checked executably.
5. **Write** the proof record into the envelope (`## Proof record` section), pointer-friendly (paths/SHAs, no pasted blobs; raw evidence stays in files/pointers).
6. **Return** `pass` / `fail` / `blocked` per the return contract, naming any missing proof or failed/blocked entry.

A `/verify` run may add a one-line run header; the rows are the contract.

## Proof record (canonical template)

The proof record lives as a `## Proof record` section inside the shared artifact envelope. One entry per acceptance criterion and per changed-surface check.

```
### <criterion or changed-surface check>
- Check: <action/command or manual step>
- Observed result: <what actually happened, one line>
- Evidence: <pointer: path, SHA, file:line, screenshot, command output>
- Status: pass | fail | blocked
- (if blocked) Blocked reason: <...>
- (if blocked) Unblock: <...>
```

Run header (optional, one line):

```
Verify run: <ISO8601> — scope: <changed surface summary> — result: pass|fail|blocked
```

## Schema validation rules

- Every acceptance criterion and every changed-surface check must have an entry.
- Status must be one of `pass`, `fail`, `blocked`.
- `blocked` requires `Blocked reason` and `Unblock` (what is needed: env, access, data).
- `blocked` counts as not-pass for Done.
- A criterion with no runnable check and no evidence cannot be marked `pass`.
- Hard reject: any "done" claim without a proof record is invalid; `/verify` returns `fail` and names the missing proof.

## Evidence rules (non-proof proxies)

Allowed evidence (proof):
- Executable command or test run with captured output (command + exit/result).
- Screenshot / video / artifact pointer showing the observed behavior.
- Diff or commit-range pointer for the change under proof.
- Read-only state value confirming the UI/behavior (e.g. selected item id).
- Manual observation only when labeled `manual`, treated as weakest evidence; never satisfies a criterion checkable executably.

Non-proof proxies do not count and are explicit failures, not warnings: "compiled", "looks good", "I checked", file mtimes, cached output, self-reports, unlabeled proxies. The phrases "compiled", "looks good", "I checked" are hard-rejected.

## Feature map and walkthrough (P2)

`/verify` collects the scoped feature map and end-user walkthrough evidence as part of Prove:
- Scope expansion: start from the envelope's declared Changed surface, then expand to every user-facing surface/flow it touches; non-user-facing changes record a "no user-facing surface changed" attestation.
- Minimum walkthrough evidence: one happy-path walkthrough through the real UI/end-user surface; add at least one failure/edge-path walkthrough when the changed surface has error or boundary states. Evidence is pointers (screenshot/video/state value), captured twice where feasible.
- Feature-map schema (per surface/flow) is owned by P2; `/verify` writes the `feature-map.md` artifact and points it from the envelope's Artifact bundle. `/verify` does not redefine the schema; it applies P2's.

## Envelope write

- Writes the `## Proof record` section (and pointers to `feature-map.md`) into the envelope in place.
- Adds/updates the proof-record pointer in the envelope's Artifact bundle.
- Appends a one-line run header when a run is recorded.
- Keeps records pointer-friendly (paths/SHAs); no pasted blobs.

## Return contract

- `pass`: every acceptance criterion and changed-surface check has `Status: pass`, plus feature map (or no-user-facing-surface attestation) with walkthrough evidence pointers.
- `fail`: any `fail` entry, schema violation, missing proof, or non-proof proxy used; names the missing/failed proof.
- `blocked`: any `blocked` entry (counts as not-pass); names the blocker pointer and unblock action.

Done impact: Done requires proof record with `pass` for every acceptance criterion; any `fail` or `blocked` entry blocks Done and surfaces a named blocker pointer.

## Boundaries

- `/verify` delegates deterministic-fix authoring to `pstack-tdd` and proof-standard judgment to `principle-prove-it-works`; it does not invent fixes or stand in for the judge.
- Failure triage and correction records belong to P5; `/verify` only reports.
- Neither copies rule text from referenced skills/principles; each adds one Relationship line per reference.

## Relationships

Relationship: P1 (Verification-First) — owns the proof-record schema and non-proof rejection rule; /verify implements it.
Relationship: P2 (User-Centric Simulation) — owns the feature-map schema and walkthrough evidence; /verify collects scoped surface + walkthrough pointers.
Relationship: principle-prove-it-works — proof standard (real artifact, no proxies); /verify cites it and does not copy its rules.
Relationship: show-me-your-work — decision/evidence trail convention (TSV); proof-record entries may be cited as evidence pointers.
Relationship: pstack-tdd — deterministic correction checks; /verify delegates fix authoring and does not invent fixes.
