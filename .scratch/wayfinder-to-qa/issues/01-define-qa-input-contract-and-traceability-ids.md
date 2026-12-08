# 01: Define QA input contract and traceability IDs

**Type:** grilling
**Status:** resolved
**Blocked by:** None (can start immediately)

## Question

What is the exact `/to-qa` input contract and ID scheme? Decide the required shape for the grill/spec inputs (`## Requirements`, `## Critical points`, `## Suspicion points`), the required ID format and uniqueness rules (`REQ-*`, `CRIT-*`, `SUSP-*`), where IDs may appear (standalone grill file like `docs/grill/<feature-slug>.md` and/or spec sections), how `/to-qa` locates inputs (args/paths/convention), and the exact error/blocker behavior when required categories or IDs are missing or malformed. The decision must be concrete enough to write the skill's "Inputs" section and a template.

## Answer

**Decision (locked):** slug-first invocation, single-source input (grill preferred), prefixed numeric IDs, hard-error validation.

### Invocation / input location
- Generate: `/to-qa generate <feature-slug> [--grill <path|none>] [--spec <path>] [--tickets <path|dir>]`
- Execute: `/to-qa execute <feature-slug> [--qa-dir <path>]`
- `<feature-slug>` is kebab-case and names the QA folder: `docs/qa/<feature-slug>/`.
- Defaults (when args omitted):
  - grill: `docs/grill/<feature-slug>.md`
  - spec: `.scratch/<feature-slug>/spec.md`
  - tickets: `.scratch/<feature-slug>/issues/` (optional; used for traceability when present)
  - qa dir (execute): `docs/qa/<feature-slug>/`
- `--grill none` disables grill lookup and forces spec-only fallback. `--spec` / `--tickets` override default paths.

### Required input contract (QA source)
- Stage 1 (generate) reads exactly one QA source containing the three required category headings:
  - `## Requirements`
  - `## Critical points`
  - `## Suspicion points`
- Source selection (single-source, no merge):
  1. If `--grill` is a path, use it.
  2. Else if `--grill none`, skip grill.
  3. Else if default grill file exists, use it.
  4. Else use spec (`--spec` or default spec path).
- The selected source MUST contain all 3 headings. Sections in a non-selected source are ignored (no merging, no precedence blending).
- Stage 2 (execute) reads frozen QA artifacts from `docs/qa/<feature-slug>/`; it does not re-read grill/spec as acceptance criteria.

### ID / item shape
- Valid IDs: `REQ-<n>`, `CRIT-<n>`, `SUSP-<n>` where `<n>` is a positive integer (`REQ-1`, `CRIT-2`, `SUSP-10`).
- Each traced item is a markdown list item: `- REQ-1: <statement>` (`*` also allowed).
- The ID is the first token after the list marker; `:` separates ID and statement; statement is required.
- IDs are unique within their category section. Prefix keeps categories unambiguous. IDs are stable once assigned/referenced; renumbering/removal is drift.
- Indented sub-bullets under an item are notes/context (not traced items).
- Conscious-empty exception (any category): `- SUSP-1: None identified — <reason>` (reason required). This is a traced item, not a missing item.

### Hard-error / blocker behavior (generate)
- Generate writes no QA files on validation error (no partial `docs/qa/<feature-slug>/` output).
- Errors (all blocking): missing source file; missing any required heading; category with no valid traced item; malformed ID/prefix/number; missing colon/statement; duplicate ID within a category; item under wrong category prefix.
- Error format: `QA input error (<source-path>): <heading or line N> - <problem>. Fix: <action>.`
- Execute blocks when required Stage 1 artifacts are missing/malformed; it reports blocked cases rather than inventing criteria.

### Template (minimum)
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
