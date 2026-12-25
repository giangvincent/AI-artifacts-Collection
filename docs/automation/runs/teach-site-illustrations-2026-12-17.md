---
version: 8
updated_at: "2026-12-17T06:14:00Z"
goal: "Upgrade the teach-site skill so every lesson its create-pipeline generates demonstrates the topic with vivid inline SVG illustrations: a concept diagram, a data-style chart, a vocabulary scene and a pronunciation diagram."
acceptance_criteria:
  - "AC1: prompts/create.md instructs the creating agent to include, in every new lesson, at least one inline SVG figure of each of the four kinds (concept diagram, data-style chart, vocabulary scene, pronunciation diagram), each with role=\"img\", an aria-label and a <title> for accessibility"
  - "AC2: create.md forbids external/raster imagery (network <img>, chart libraries, remote scripts) so lessons stay self-contained and offline"
  - "AC3: assets/site.css ships .illus figure styles (framed figure block, target-language caption, print rule) consistent with the existing house look"
  - "AC4: new self-contained templates/tests/test_illustrations.js passes on a four-kinds fixture lesson and fails when a kind is missing or an external image is used; exits 0 in the skill repo"
  - "AC5: SKILL.md documents the illustration contract (four kinds, inline-only, accessibility) and lists test_illustrations.js under Verification"
  - "AC6: existing verification stays green: node test_correction_contract.js exits 0 in the skill repo"
  - "AC7: every changed file under skills/teach-site/ is byte-identical to its counterpart in ~/.agents/skills/teach-site/ (hub mirror diff clean)"
scope:
  in:
    - "skills/teach-site/templates/prompts/create.md"
    - "skills/teach-site/templates/assets/site.css"
    - "skills/teach-site/templates/tests/test_illustrations.js (new)"
    - "skills/teach-site/SKILL.md"
    - "~/.agents/skills/teach-site/ (hub mirror, file copy)"
  non_goals:
    - "server.py changes"
    - "prompts/check.md and the correction pipeline"
    - "existing course repos (e.g. ~/Documents/learn-german-fast) and re-illustrating already-created lessons"
    - "external image APIs, raster images, matplotlib/graphviz, any new pip/npm dependency"
changed_surface:
  - "skills/teach-site/templates/prompts/create.md"
  - "skills/teach-site/templates/assets/site.css"
  - "skills/teach-site/templates/tests/test_illustrations.js"
  - "skills/teach-site/SKILL.md"
  - "~/.agents/skills/teach-site/* (mirror)"
constraints_risks:
  - "teach-site must stay Tier-2 portable (python3 server, node tests, zero new deps); inline SVG was chosen over generated/API images for that reason"
  - "create.md is a {PLACEHOLDER} template consumed headlessly by cmd -p --yolo runs; new prose must introduce no placeholders and no shell-sensitive breakage"
  - "Prompt grows by roughly 2-3 KB per lesson run; accepted as the trade for consistent figure quality"
  - "SVG authoring quality varies by model; mitigated with four concrete skeleton patterns plus mandatory accessibility markup"
  - "Hub mirror is not git-tracked; divergence risk is handled by the AC7 diff check after every change"
artifact_bundle:
  diff: "eb91806..7615a86"
  proof_record: "docs/automation/runs/teach-site-illustrations-2026-12-17/proof.md"
  feature_map: "docs/automation/runs/teach-site-illustrations-2026-12-17/feature-map.md"
  judge_verdict: "docs/automation/runs/teach-site-illustrations-2026-12-17/judge-1-pass.md"
  gate_cards:
    - "docs/automation/runs/teach-site-illustrations-2026-12-17/gate-merge.md"
  correction_records: []
  revised_plan: "docs/automation/runs/teach-site-illustrations-2026-12-17/revised-plan.md"
gate_status:
  current_phase: "done"
  blocked: false
  reason: null
branch: "agent-loop/teach-site-illustrations-20261217-1112"
---

# teach-site illustrations — run notes

## Goal narrative

The teach-site skill generates language lessons via a headless create pipeline
(`prompts/create.md` run by the website's buttons). Lessons are text-heavy:
they read well but demonstrate nothing visually. The upgrade makes every newly
generated lesson include four kinds of vivid, hand-authored inline SVG
illustrations — concept diagram, data-style chart, vocabulary scene,
pronunciation diagram — styled by `site.css`, self-contained (works offline),
with accessibility markup. Because the create prompt is the single hook point,
the change is prompt + CSS + a verification test + docs, then mirrored to the
hub copy that the other AI agents read.

Interview decisions (operator, 2026-12-17): medium = inline SVG; kinds = all
four; scope = skill + hub mirror; branch = checkout main, pull latest, fresh
agent-loop branch (recorded as `agent-loop/teach-site-illustrations-20261217-1112`).

## Plan

1. **Branch policy** (after approval): checkout `main`, `git pull`, create
   `agent-loop/teach-site-illustrations-20261217-1112` from it. → verify:
   `git branch --show-current`.
2. **create.md** — add a "Vivid illustrations" requirements block: four kinds,
   one `<figure class="illus" data-illus="concept|chart|vocab|sound">` each with
   inline `<svg>`, `role="img"` + `aria-label` + `<title>`, caption in the
   target language, inline-only rule (no network `<img>`, no chart libs), plus
   one compact SVG skeleton pattern so figures stay consistent. → verify: file
   contains all four `data-illus` kinds, no new `{PLACEHOLDER}` tokens.
3. **site.css** — add `.illus` figure frame, caption styling, dark/print rules
   matching the existing house look. → verify: classes referenced by the
   prompt exist in the CSS.
4. **test_illustrations.js** — self-contained node test (inline fixture
   lesson): passes with all four kinds + a11y markup; fails on missing kind,
   missing a11y, or external/raster imagery. Mirror of the
   `test_correction_contract.js` self-contained pattern. → verify: run node,
   expect exit 0 on fixture, non-zero on mutated fixture (assert-based).
5. **SKILL.md** — document the illustration contract in the system map and add
   the test to Verification. → verify: test listed, contract present.
6. **Hub mirror** — copy the four files to `~/.agents/skills/teach-site/…`.
   → verify: `diff -r` clean (AC7).
7. **Prove** — run all deterministic checks; end-user walkthrough evidence of a
   fixture lesson page rendering (feature map + proof record).
8. **Judge** — isolated subagent on the artifact bundle only.

## Acceptance criteria

See frontmatter `acceptance_criteria` (AC1–AC7).

## Scope

In: the four skill files above + the hub mirror copy. Non-goals: server.py,
check pipeline, existing course repos, external APIs, new dependencies.

## Changed surface

As in frontmatter `changed_surface`.

## Constraints & risks

As in frontmatter `constraints_risks`.

## Monitor

http://localhost:4176
PID 60042 (`kill 60042` to stop)
envelope: /Users/giangvincent/Documents/personal/AI Skills - Extensions - Plugins/docs/automation/runs/teach-site-illustrations-2026-12-17.md

## Approval record

Approved by human: giangvincent — 2026-12-17T05:58:36Z — "approved: docs/automation/runs/teach-site-illustrations-2026-12-17.md" (operator picked "Approve" for the draft plan, four SVG kinds, skill + hub mirror, fresh agent-loop branch from main)

Approved by human: giangvincent — 2026-12-17T06:10:00Z — "approved: docs/automation/runs/teach-site-illustrations-2026-12-17.md merge gate" (operator picked "Approved"; merge-ready; human merges manually)

## Run closure (ready to merge / PR guidance)

Done at version 8. Prove pass (proof.md, all AC1–AC7), judge pass
(judge-1-pass.md, zero blockers/majors, two minors), merge gate approved
(gate-merge.md). No correction records.

**Ready to merge / PR guidance (manual, never executed by the loop):**
merge `agent-loop/teach-site-illustrations-20261217-1112` → `main`
(`git checkout main && git merge agent-loop/teach-site-illustrations-20261217-1112`,
or open a PR from that branch). Commits on the branch: eb91806 (run open),
7615a86 (the upgrade), 903931a + bcec7a3 + final (run artifacts).
Rollback after merge: `git revert` the merge commit; mirror the hub again.

Left for human approval (does not block Done): `revised-plan.md` — extends
test_illustrations.js to catch SVG `<image href>`/CSS `url()` externals and
clarifies SKILL.md's verification-layout note.
