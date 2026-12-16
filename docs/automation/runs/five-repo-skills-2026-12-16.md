---
version: 2
updated_at: "2026-12-16T00:05:00Z"
goal: "Analyze 5 GitHub skill/plugin repos (humanizer, ego-lite, web-agent-testers, openaeo, briefproof) and install their skills into Command Code and Hermes agent, then archive the skills and plugin structures into this collection repo with extraction-log.tsv provenance."
acceptance_criteria:
  - "AC1: Each of the 7 skill folders (humanizer, ego-browser, openaeo, web-agent-testers-skill, briefproof-build, briefproof-change, briefproof-check) exists with a parseable SKILL.md (frontmatter name matches folder, non-empty description) in ~/.commandcode/skills/, ~/.hermes/skills/, and this repo's skills/."
  - "AC2: extraction-log.tsv gains one row per artifact with source 'github (owner/repo)'."
  - "AC3: plugins/web-agent-testers and plugins/briefproof archives exist in this repo with their manifest files (plugin.json / marketplace.json or equivalent), whitelist content only (manifests/docs/scripts — no runtime binaries, no node_modules)."
  - "AC4: A deterministic check script passes for AC1-AC3 and AC5, and its proof record is written with per-criterion Status lines."
  - "AC5: No installed skill name collides with an existing skill folder in either agent's skills directory."
scope:
  in:
    - "Clone the 5 repos into the session scratchpad (read-only analysis)"
    - "Copy skill folders into repo skills/, ~/.commandcode/skills/, ~/.hermes/skills/"
    - "Rename briefproof's build/change/check skills to briefproof-build/briefproof-change/briefproof-check (pstack rename precedent) and fix frontmatter name fields"
    - "Archive plugin structures for web-agent-testers and briefproof under plugins/ (whitelist: manifests, docs, scripts)"
    - "Append provenance rows to extraction-log.tsv"
    - "Write and run a deterministic check script; emit proof record + feature map"
  non_goals:
    - "No git push, no PR creation, no merge execution"
    - "No porting of briefproof's Claude-Code-only mod (hooks/register.tsx) — archived only"
    - "No full archive of openaeo knowledge/ (pointer note only) and no full clones of ego-lite assets/demo sites/tests"
    - "No changes to docs/WORKFLOWS.md or AUTOMATIONS.md drift tables"
    - "No running/smoke-testing any installed skill (structural install only)"
    - "No branches: operator explicitly chose direct-to-main commits (override recorded in Constraints)"
changed_surface:
  - "skills/humanizer/ (new)"
  - "skills/ego-browser/ (new)"
  - "skills/openaeo/ (new)"
  - "skills/web-agent-testers/ (new, hoisted from plugin)"
  - "skills/briefproof-build/ (new, renamed from briefproof skills/build)"
  - "skills/briefproof-change/ (new, renamed from briefproof skills/change)"
  - "skills/briefproof-check/ (new, renamed from briefproof skills/check)"
  - "plugins/web-agent-testers/ (new archive)"
  - "plugins/briefproof/ (new archive)"
  - "extraction-log.tsv (append rows)"
  - "~/.commandcode/skills/{7 skill folders} (install)"
  - "~/.hermes/skills/{7 skill folders} (install)"
constraints_risks:
  - "Operator override: commits go directly to local main (recorded 2026-12-16); no push. Reversible via git revert/reset."
  - "ego-browser skill documents the ego lite app; app not installed — skill loads but browser tooling needs app setup (documented in feature map)."
  - "web-agent-testers skill may reference plugin-relative script paths (wat CLI); hoisting may break CLI wiring — plugin folder archived as fallback path, noted in feature map."
  - "briefproof skills assume its Claude-Code mod (state tool); installed flat they load but the ledger/pane features are unavailable — limitation recorded."
  - "Skill frontmatter names must match folder names after rename or agents may mis-index them."
  - "All 5 repos are MIT licensed; provenance noted in log rows."
artifact_bundle:
  diff: null
  proof_record: null
  feature_map: null
  judge_verdict: null
  gate_cards: []
  correction_records: []
  revised_plan: null
gate_status:
  current_phase: "plan"
  blocked: true
  reason: "hard gate: human approval missing"
branch: "main"
guidance_docs:
  - "docs/automation/runs/README.md"
---

# Five-repo skills analysis + install — run notes

## Goal

Analyze five GitHub repos of agent skills/plugins, install their skill folders into
Command Code (`~/.commandcode/skills`) and Hermes agent (`~/.hermes/skills`), and
archive them into this collection repo following the existing floorplan precedent
(skills hoisted to `skills/`, plugin manifests to `plugins/`, rows in
`extraction-log.tsv`).

## Analysis of the 5 repos

| Repo | What it is | Installable units | Notes |
|---|---|---|---|
| blader/humanizer (81.4k★, MIT) | Editing skill that removes AI-writing tells (26 patterns from Wikipedia's "Signs of AI writing") | `skills/humanizer/` (SKILL.md + plugin packaging dirs) | Pure prose-editing skill; no runtime deps |
| citrolabs/ego-lite (28k★, MIT) | Browser for AI agents + `ego-browser` connection skill | `skills/ego-browser/` | Skill loads everywhere; actual browser needs the free ego lite app (macOS/Windows; Linux on roadmap). Repo carries a `hermes-agent` topic — targets Hermes natively |
| pierridotite/web-agent-testers (112★, MIT) | Claude Code plugin: 7 persona AI testers drive a site, every path compiles to a Playwright test (ECR format) | `plugins/web-agent-testers/` (skill + personas.json + wat CLI + docs) | `wat` is a Node CLI inside the plugin; plugin-relative paths may need care when hoisted |
| wespreadjam/openaeo (1.4k★, MIT) | AEO audit skill: prompts/answers/score/accuracy/site/devtools steps + fix list | `skills/openaeo/` (+ big `knowledge/` base) | Python 3 stdlib only; knowledge/ archived pointer-only |
| dmitribogatenkov/briefproof (187★, MIT) | Claude Code plugin: brief → quoted requirements → spec → tickets → blind acceptance check + capybara pane mod | `skills/build`, `skills/change`, `skills/check`, `skills/adopt` + mod `hooks/register.tsx` | Mod is Claude-Code-only; skills renamed briefproof-* on install; adopt skill pending inspection during build |

## Plan

1. Clone the 5 repos into the session scratchpad; inspect each skill/plugin structure.
2. Copy skill folders to `skills/` in this repo (briefproof renamed to `briefproof-*`).
3. Archive plugin structures to `plugins/web-agent-testers/` and `plugins/briefproof/`
   (whitelist: manifests/docs/scripts, no binaries/node_modules).
4. Install the same skill folders into `~/.commandcode/skills/` and `~/.hermes/skills/`.
5. Append rows to `extraction-log.tsv` (category, name, status=copied, source=github (owner/repo), notes).
6. Write `docs/automation/runs/five-repo-skills-2026-12-16/check.py` — deterministic
   structural checks for AC1-AC5; run it; emit `proof.md` + `feature-map.md`.
7. Hand artifact bundle to isolated judge.

## Acceptance criteria

See frontmatter `acceptance_criteria` (AC1-AC5). Observable: folders exist in all three
locations, SKILL.md frontmatter parses and matches, log rows present, check script passes.

## Scope

In: skill extraction, renaming, installation to both agents, plugin archival, log rows,
deterministic verification. Out: pushing, PRs, mods porting, knowledge/ full archive,
skill execution, doc drift updates. See frontmatter.

## Changed surface

See frontmatter `changed_surface`.

## Constraints & risks

See frontmatter `constraints_risks`.

## Gate status

- Phase: **plan** — blocked awaiting human approval.
- Branch: `main` (operator chose direct-to-main commits; recorded override — no push, no PR).

## Monitor

- URL: http://localhost:4174
- PID: `kill 54438` to stop
- Envelope: /Users/giangvincent/Documents/personal/AI Skills - Extensions - Plugins/docs/automation/runs/five-repo-skills-2026-12-16.md

## Approval record

(awaiting operator approval)
