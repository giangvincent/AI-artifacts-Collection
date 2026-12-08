# Monitor v1 — Envelope / Run Convention

This document locks the convention for the **monitor v1** artifact that
`tools/automation-monitor` watches. It is a documentation/spec convention only;
no implementation is defined here beyond the contract the monitor (and any
producer of these files) must follow.

Related specs (by reference, rules not copied):
- `docs/specs/automation-loop.md` — machine-readable envelope schema and refined
  phase loop.
- `docs/specs/verified-agent-loop.md` — base envelope and invariants P1–P5.
- `skills/agent-loop/SKILL.md` — orchestrator skill (directory named `agent-loop`;
  skill name `verified-agent-loop`; rename pending in some hosts — path above is
  canonical for v1).

---

## 1. Path convention

- Committed file at:

  ```
  docs/automation/runs/<slug>.md
  ```

- `<slug>` is a **human-readable run id** chosen by the operator (e.g. a feature
  name plus a date: `auth-refactor-2026-03-14`). It is not a UUID and carries no
  semantic meaning to the monitor beyond being a stable label and the file's
  basename.
- Recommended slug shape: lowercase kebab-case, `^[a-z0-9][a-z0-9-]*$`, no
  spaces, no path separators. The monitor does not reject other names, but
  non-conforming slugs may render poorly in UIs.
- The monitor is **pointed at the file path** by the operator; it does not
  discover files by directory scan in v1. The directory `docs/automation/runs/`
  is the conventional home, not a hard-coded scan root.
- One file = one run. A run is append/replace in place via the versioned
  read-modify-write protocol of `automation-loop.md` §4.2; the monitor is a
  read-only consumer.

## 2. File format

- Markdown file with a YAML frontmatter block delimited by `---` on its own lines
  at the top of the file, followed by a Markdown body:

  ```markdown
  ---
  version: 1
  ...
  ---
  # Human-readable title

  Body narrative here.
  ```

- The **frontmatter** is the machine-readable envelope the monitor parses.
- The **body** is the human-readable narrative (the verified-agent-loop envelope
  body). The monitor does **not** parse the body into structured fields; it
  displays the full raw Markdown body in a collapsible/raw section.
- Encoding: UTF-8. Line endings: LF preferred (CRLF tolerated by most YAML
  parsers; monitor should normalize).
- If the frontmatter is missing or unparseable, the monitor reports a clear
  error (see §8) and shows whatever body it can recover.

## 3. Frontmatter schema

Types are YAML/JSON types. "required" means the monitor reports a missing-field
error when absent; "optional" means absence is allowed and rendered as
`none`/empty.

### 3.1 Base fields (from `automation-loop.md` §4.2)

| Field | Type | Required | Notes |
|---|---|---|---|
| `version` | int (>= 1) | yes | Optimistic-concurrency counter; increments on every update. Monitor displays it. |
| `updated_at` | string (ISO-8601) | no | Last update timestamp. Used by R7. |
| `goal` | string | yes | One-sentence goal. |
| `acceptance_criteria` | list of strings | yes | Observable statements; optional leading `AC1:` id. |
| `scope` | object | yes | See below. |
| `scope.in` | list of strings | yes | In-scope items. |
| `scope.non_goals` | list of strings | yes | Explicit non-goals. |
| `changed_surface` | list of strings | yes | Files/components/routes/APIs/user flows. |
| `constraints_risks` | list of strings | yes | Constraints and risks. |
| `artifact_bundle` | object | yes | Pointers (see §5). Required object; individual pointers may be null/empty. |
| `gate_status` | object | yes | See below. |
| `gate_status.current_phase` | string | yes | One of the refined phase values (§4). |
| `gate_status.blocked` | bool | yes | Whether the run is blocked. |
| `gate_status.reason` | string or null | yes (key present) | Required-to-be-present key; `null` when not blocked, a non-empty string when blocked. Conceptually required-when-blocked. |

`artifact_bundle` sub-fields (all keys required to be present; values nullable):

| Field | Type | Required (key) | Notes |
|---|---|---|---|
| `artifact_bundle.diff` | string or null | yes (key) | Diff/commit-range pointer. |
| `artifact_bundle.proof_record` | string or null | yes (key) | Proof record pointer. |
| `artifact_bundle.feature_map` | string or null | yes (key) | Feature map pointer. |
| `artifact_bundle.judge_verdict` | string or null | yes (key) | Judge verdict pointer. |
| `artifact_bundle.gate_cards` | list of strings | yes (key) | Gate card pointers (may be `[]`). |
| `artifact_bundle.correction_records` | list of strings | yes (key) | Correction record pointers (may be `[]`). |
| `artifact_bundle.revised_plan` | string or null | yes (key) | Revised-plan proposal pointer (self-improvement). |

### 3.2 Monitor v1 additions

| Field | Type | Required | Notes |
|---|---|---|---|
| `branch` | string | yes | The git branch recorded for the run (a plain string, e.g. `feat/foo`). Recorded, not verified against the live repo by the monitor. |
| `guidance_docs` | list of strings | no | Extra guidance docs (paths/URLs) merged into R6. May be omitted or `[]`. |

### 3.3 Type strictness

- Booleans must be real YAML booleans (`true`/`false`), not strings.
- Lists must be YAML sequences, not comma strings.
- `null` may be written as `null`, `~`, or an empty value.
- Unknown extra fields are allowed and ignored (forward-compatible).

## 4. Refined phase values (R2 highlighting)

`gate_status.current_phase` must be one of these refined phase names:

```
plan, build, test, merge, review, self-improvement, done
```

- `Gate` is **cross-cutting** (it can occur before any risky action, including
  merge) and is **not** a checklist step. When `gate_status.blocked` is true, the
  monitor shows a blocked banner with `gate_status.reason` regardless of phase.
- Canonical display order for the phase checklist (R2):

  ```
  plan -> build -> test -> merge -> review -> self-improvement -> done
  ```

  (Note: `self-improvement` is on the failure/correction path and may loop back
  to `plan`/`build`/`test`; the monitor still renders it in this fixed position.)

## 5. Artifact bundle pointer resolution

Pointers are **strings** (or `null`). They are never inlined blobs.

### 5.1 Forms a pointer may take

1. **Repo-relative path** (default): a path relative to the repository root,
   using `/` separators, e.g. `docs/feature-map.md`, `artifacts/proof.md`.
   No leading `./`.
2. **Absolute filesystem path**: e.g. `/Users/.../proof.md`.
3. **URL**: `http://`, `https://`, or `file://`.
4. **Git SHA / commit range**: e.g. `abc1234` or `abc1234..def5678`. Treated
   as a non-file pointer (displayed verbatim, no existence check).
5. `null` or empty string -> "none".

### 5.2 Resolution rules (monitor)

- Determine the **repo root** for a relative pointer: walk upward from the
  envelope file's directory until a directory containing a `.git` entry is found;
  that directory is the repo root. If none is found, fall back to the envelope
  file's parent directory.
- If the pointer is a URL -> use it directly.
- If the pointer is an absolute filesystem path -> use it directly.
- If the pointer looks like a git SHA/commit range (matches
  `^[0-9a-f]{7,40}(\.\.[0-9a-f]{7,40})?$` and contains no `/`) -> treat as a
  SHA pointer; display verbatim; no file existence check.
- Otherwise treat as repo-relative: resolve against the repo root.
- Existence check: `stat` the resolved path. If present, mark `exists`; if not,
  mark `missing`.
- For display/open: if present, offer a link (best effort — `file://` URL or an
  editor-open action); if missing, render the path with a "missing" badge. The
  monitor never fails the whole view because one pointer is missing.

## 6. Body sections (recommended, not parsed)

The monitor displays the raw body verbatim in a collapsible section. Recommended
(but not required) sections, consistent with the verified-agent-loop envelope
body:

- `## Goal` / narrative context
- `## Plan` / `## Plan/notes`
- `## Acceptance criteria`
- `## Scope`
- `## Changed surface`
- `## Constraints & risks`
- `## Proof record` (P1) — may be inlined or pointed
- `## Feature map` pointer note
- `## Gate status` / `## Approval record`
- `## Correction records` / `## Self-improvement`

The monitor does not require or parse any heading. If a producer omits them, the
monitor still renders the raw body. If a producer inlines large blobs, the
monitor shows them as-is (producers should prefer pointers).

## 7. How R1-R7 are derived

### R1 — Current phase + blocked/reason (header)

- Source: `gate_status.current_phase`, `gate_status.blocked`, `gate_status.reason`.
- Render: current phase name (highlighted), plus a blocked banner with `reason`
  when `blocked == true`. If `blocked` is true but `reason` is null/empty, render
  reason as "(no reason provided)" and flag a validation warning.

### R2 — Phase checklist / progress

- Source: `gate_status.current_phase`.
- Render the seven phases in canonical order (§4). For each phase:
  - `done` — if its index < current phase's index, OR current phase is `done`.
  - `current` — if it equals current phase (and not `done`).
  - `blocked` — if it is current AND `gate_status.blocked` is true (overlay).
  - `pending` — otherwise.
- Special cases:
  - `current_phase == "done"` -> all phases `done`.
  - `current_phase` not in the list -> render all as `unknown`, highlight none,
    and emit a validation error (§8).
  - `self-improvement` may have occurred multiple times; v1 does not track
    iterations, only the current phase.
- `Gate` is cross-cutting: not a row. When blocked, show the blocked banner (R1)
  in addition to the phase row state.

### R3 — Artifact bundle list

- Source: `artifact_bundle`.
- Render labeled rows for each pointer, in this order:
  1. `diff` -> "Diff / commit range"
  2. `proof_record` -> "Proof record"
  3. `feature_map` -> "Feature map"
  4. `judge_verdict` -> "Judge verdict"
  5. `gate_cards[]` -> "Gate cards" (one row per entry)
  6. `correction_records[]` -> "Correction records" (one row per entry)
  7. `revised_plan` -> "Revised plan"
- For each, resolve (§5) and show path/SHA + exists/missing badge + open link
  when available. Null/empty -> "none".

### R4 — Proof-of-work summary

- Source: `artifact_bundle.proof_record`.
- If null/empty -> render "No proof record pointer."
- If pointer present but not resolvable/readable -> render
  "(link only / not parsed)" plus the pointer.
- If readable, attempt a **best-effort** lightweight parse:
  - Scan lines for the pattern `Status:` (case-insensitive) followed by a value.
  - Count occurrences of `pass`, `fail`, `blocked` (case-insensitive, word
    boundary).
  - Also count `###` headings as "criteria entries" if present.
  - Render: `pass: N, fail: M, blocked: K (of T status lines)` plus a note that
    parsing is best-effort. If zero status lines are found, render
    "(no 'Status:' lines found; link only)".
- The monitor must not fail if the file is large or malformed; truncate display
  to a reasonable size.

### R5 — Self-improvement notices

- Source: `artifact_bundle.revised_plan`, `artifact_bundle.correction_records[]`.
- Render:
  - `revised_plan`: if present, show pointer + (if readable) the first heading
    or first non-empty line as a one-line summary; else "none".
  - `correction_records`: list each pointer; if readable, extract the first
    heading or first non-empty line as a summary; else show pointer only.
  - If both empty -> "No self-improvement artifacts."

### R6 — Guidance docs

- Source: hardcoded default set **union** `guidance_docs` frontmatter (dedupe,
  preserve order: defaults first, then frontmatter extras in listed order).
- Default set (v1):
  1. `docs/specs/automation-loop.md`
  2. `docs/specs/verified-agent-loop.md`
  3. `skills/agent-loop/SKILL.md`
- Render as a list of links; resolve each (§5) and badge exists/missing. A
  missing default is a warning (the spec/skill may have moved) but not fatal.
- Note on rename: the skill directory is `skills/agent-loop/` while the skill
  name is `verified-agent-loop`. If/when the directory is renamed, update the
  default path here and in any monitor default list.

### R7 — "What have done" timeline / log

- Source: `updated_at`, `artifact_bundle` pointers, body (best effort).
- v1 has **no authoritative activity log**. Render best-effort:
  1. `updated_at` timestamp (if present) as "Last updated: ...".
  2. An "Artifacts present" list: the subset of R3 pointers that resolve as
     existing files, as a rough progress indicator.
  3. Optional body hints: if the body contains lines that look like ISO dates or
     dated headings, they may be listed as "body mentions" (not required; monitor
     may skip this).
- Do not invent timestamps or events. If `updated_at` is absent, show
  "Last updated: (not recorded)".

## 8. Validation and error reporting

The monitor should validate and report, never crash:

- Missing required field -> error listing the field path (e.g.
  `frontmatter.gate_status.current_phase is required`).
- Wrong type -> error with expected vs actual.
- Unknown `current_phase` -> error + R2 `unknown` state.
- YAML parse failure -> error with parser message; body still shown if recoverable.
- `blocked: true` with null/empty `reason` -> warning (R1 renders placeholder).
- `version` not an int -> error.
- `guidance_docs` non-list -> error; ignore the field if unrecoverable? Prefer:
  error and treat as `[]`.
- Missing pointers (R3) -> per-pointer "missing" badge, not a global error.

## 9. Example envelope

```markdown
---
version: 3
updated_at: "2026-03-14T09:42:00Z"
goal: "Refactor auth module to use new token store"
acceptance_criteria:
  - "AC1: login returns 200 with valid credentials"
  - "AC2: expired tokens are rejected with 401"
scope:
  in:
    - "src/auth/**"
    - "tests/auth/**"
  non_goals:
    - "OAuth provider changes"
changed_surface:
  - "src/auth/tokenStore.ts"
  - "src/auth/middleware.ts"
constraints_risks:
  - "Token store migration is one-way"
artifact_bundle:
  diff: "abc1234..def5678"
  proof_record: "docs/runs/auth/proof.md"
  feature_map: "docs/runs/auth/feature-map.md"
  judge_verdict: "docs/runs/auth/judge-verdict.md"
  gate_cards:
    - "docs/runs/auth/gate-merge.md"
  correction_records: []
  revised_plan: null
gate_status:
  current_phase: "test"
  blocked: false
  reason: null
branch: "feat/auth-token-store"
guidance_docs:
  - "docs/specs/automation-loop.md"
---

# Auth token store refactor — run notes

Free-form narrative. The monitor shows this raw body in a collapsible section.

## Approval record

Merge gated; awaiting approval (see gate card pointer).
```

---

## 10. Non-goals of this convention

- No runtime/daemon behavior, scheduling, or file watching mechanism is specified
  here. `tools/automation-monitor` owns transport; this doc owns the artifact
  contract.
- No write path: the monitor is read-only. Producers follow
  `automation-loop.md` §4.2 concurrency rules.
- No authentication/authorization on files; repository access controls apply.
- No migration tooling for older envelopes; v1 assumes the schema above.
- R4/R5 parsing is best-effort only and must not become a hard dependency for
  display.
