# Proof record — teach-site-illustrations-2026-12-17

Diff: commit range `eb91806..7615a86` on branch `agent-loop/teach-site-illustrations-20261217-1112`
(4 files under `skills/teach-site/`, +173/−1; hub mirror copy outside git).

All deterministic checks were run against a synthesized fixture course
(`python3 server.py --check` requires a course layout: lessons/, prompts/,
course.json — assembled in the session scratchpad from the templates plus a
fixture lesson `0001` carrying all four `.illus` figures).

Deterministic checks:

| Check | Result | Exit |
|---|---|---|
| `node test_illustrations.js` (templates/tests) | ALL PASS — 11 checks | 0 |
| `node test_correction_contract.js` (fixture course root) | ALL PASS — 11 checks | 0 |
| `node test_history_render.js` (fixture course root) | ALL PASS (0 practice files → empty map) | 0 |
| `python3 server.py --check` (fixture course) | `self-check OK: 1 lessons, 0 practice files` | 0 |
| `diff -r skills/teach-site ~/.agents/skills/teach-site` | identical | 0 |

### AC1 — create.md instructs four kinds + accessibility markup

Evidence: `prompts/create.md` "Vivid illustrations" block mandates exactly four
`<figure class="illus" data-illus="…">` figures (concept, chart, vocab, sound)
each with `role="img"`, `aria-label`, `<title>`, `<figcaption>`; `server.py
--check` placeholder validation passed → no unknown `{PLACEHOLDER}` was
introduced.

Status: pass

### AC2 — inline-only rule (self-contained lessons)

Evidence: create.md forbids `<img>`, network URLs, chart libraries, base64;
`test_illustrations.js` catches every violation class (`<img>`, `src="http…`,
`data:image`, external `<script>`) — all negative checks PASS.

Status: pass

### AC3 — site.css `.illus` styles

Evidence: `templates/assets/site.css` ships the framed figure block, svg
sizing, caption styling and print rule; walkthrough screenshot shows framed
figures in the site palette.

Status: pass

### AC4 — new self-contained test passes, fails on violations

Evidence: 11/11 PASS including negative mutations: missing kind, external
imagery (4 forms), placeholder `aria-label`/`<title>`, missing figcaption,
fifth `.illus` figure. Self-contained: runs from templates/tests with no assets.

Status: pass

### AC5 — SKILL.md documents the contract and lists the test

Evidence: "Illustrations:" bullet under Other contracts;
`node test_illustrations.js` added to the Verification block ("All of these
exit non-zero on failure").

Status: pass

### AC6 — existing verification stays green

Evidence: `test_correction_contract.js` ALL PASS in the fixture course-root
layout (it reads `assets/site.js` beside itself, so it cannot run bare from
`templates/tests/` — pre-existing property, unchanged by this run);
`test_history_render.js` exit 0.

Status: pass

### AC7 — hub mirror byte-identical

Evidence: `diff -r skills/teach-site /Users/giangvincent/.agents/skills/teach-site`
→ no output (identical) after copying the four changed files.

Status: pass

Walkthrough evidence (P2): `walkthrough.png` in this folder — fixture lesson
rendered over localhost, four `.illus` figures framed and styled, practice UI
intact. Console errors during the walkthrough were fixture-environment 404s
only (course base `style.css`, `/api/*`, favicon — not present in a static
fixture; the real server supplies them).

Overall Status: pass
