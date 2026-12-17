---
version: 3
updated_at: "2026-12-16T22:35:00Z"
goal: "Install context-mode (mksglu/context-mode) into Command Code and Hermes Agent, then re-extract every installed agent artifact into this collection."
acceptance_criteria:
  - "AC1: context-mode is installed and registered as an MCP server in both Command Code and Hermes Agent."
  - "AC2: `context-mode doctor` reports PASS for both agents (or each failing check is documented with a fix command)."
  - "AC3: This repo gains a context-mode section (skills/plugin/mcp entries) in the flat layout plus README and extraction-log rows."
  - "AC4: A full re-extraction of every installed agent runs and its output is merged into this repo's tables, deduped by name + content."
  - "AC5: README counts and sections (Skills, Plugins, MCP Servers, Hooks, Instructions, Manifests, Agents scanned) are regenerated and consistent with the files on disk."
  - "AC6: No secrets are copied (auth files, tokens, keys, .env excluded or REDACTED); `git status` shows only intended changes."
scope:
  in:
    - "npm install of context-mode under nvm Node v24.18.0"
    - "Command Code MCP registration + context-mode setup"
    - "Hermes Agent MCP registration + setup for supported hooks/config"
    - "Re-extraction of skills/plugins/mods/hooks/MCP/instructions/manifests from all installed agent homes"
    - "README + extraction-log.tsv regeneration"
  non_goals:
    - "No changes to agent model/provider configuration"
    - "No Context Mode Gateway (hosted service) signup"
    - "No deletion of existing archived artifacts"
changed_surface:
  - "skills/ (new context-mode skills)"
  - "plugins/ (context-mode plugin files, if shipped)"
  - "mcp/ (context-mode MCP entries)"
  - "hooks/ (context-mode hook files, if any)"
  - "extraction-log.tsv"
  - "README.md"
  - "docs/automation/runs/context-mode-install-and-reextract-2026-12-16.md"
constraints_risks:
  - "Node engine mismatch: shell node is v22.22.2; context-mode requires >=24.15.0. Operator chose nvm v24.18.0 for this task."
  - "context-mode supports 11 agents; Command Code and Hermes are not among them, so both get the generic MCP-server route (`context-mode setup` / `hermes mcp add`)."
  - "Hooks for hosts without an adapter may not be installed automatically; doctor output decides what is missing."
  - "context-mode is ELv2 (source-available), not OSI open source."
  - "Re-extraction can pull cached/vendor skill trees (e.g. Codex/Gemini caches with thousands of SKILL.md); dedupe by name + content and keep the existing extraction conventions."
  - "Operator chose to stay on main (no feature branch) for this run."
artifact_bundle:
  diff: "5073055..7086377"
  proof_record: "docs/automation/runs/context-mode-install-and-reextract-2026-12-16.md#proof-record"
  feature_map: null
  judge_verdict: null
  gate_cards: []
  correction_records: []
  revised_plan: null
gate_status:
  current_phase: review
  blocked: false
  reason: null
branch: main
guidance_docs:
  - "docs/specs/automation-loop.md"
  - "docs/specs/verified-agent-loop.md"
  - "skills/agent-loop/SKILL.md"
---

# context-mode install + full re-extraction — run notes

## Goal

Install [mksglu/context-mode](https://github.com/mksglu/context-mode) into Command Code and Hermes Agent,
then re-extract every artifact installed across all agent homes on this machine into this collection.

## Context-mode facts (intake)

- npm package `context-mode` (latest 2.2.21), binary `context-mode`, requires Node >= 24.15.0.
- It is a hook + MCP-server plugin: `ctx_execute`, `ctx_batch`, `ctx_index`, `ctx_search`, `ctx_resume`,
  `ctx_stats`, `ctx_doctor`, `ctx_upgrade`, `ctx_purge`. Data stays local in `~/.context-mode`.
- ELv2 license (source-available). Native installs exist for Claude Code, Codex, Gemini CLI, Qwen, Pi, OMP,
  OpenCode, Copilot CLI, Kiro, VS Code, ZCode. Command Code and Hermes are not native targets.

## Interview decisions (hard gate)

- Node runtime: use nvm v24.18.0 for the install (shell default stays v22).
- Collection scope: full re-extract across every installed agent, then add context-mode.
- Hermes target: MCP server registration + `context-mode setup` for whatever it supports.
- Branch intent: stay on `main`, no feature branch.

## Plan

1. Run the install under nvm Node v24: `npm i -g context-mode`.
2. Command Code: register the MCP server (`command-code mcp add context-mode -- context-mode mcp` or the
   documented stdio command), then `context-mode setup --agents ...` for hooks/skills where supported, and
   `context-mode doctor` to verify.
3. Hermes Agent: `hermes mcp add context-mode -- context-mode mcp`, run setup for its config/hooks, verify
   with `hermes mcp test context-mode` and `context-mode doctor --agents ...` as supported.
4. Extract context-mode artifacts into this repo's flat layout (`skills/`, `plugins/`, `mcp/`, `hooks/`)
   and add rows to `extraction-log.tsv`.
5. Full re-extraction: walk every agent home (`~/.agents`, `~/.commandcode`, `~/.codex`, `~/.claude`,
   `~/.gemini`, `~/.pi`, `~/.cursor`, `~/.continue`, `~/.kiro`, `~/.merlin`, `~/.bmad`, the 10-agent design
   pack dirs, `~/.antigravity*`, `~/.hermes`, home root files), dedupe by name + content, keep latest
   differing variants, and merge into the existing archive.
6. Regenerate README tables and counts; verify with a dedupe/recount check.
7. Run `git status` + a secrets scan over the changed tree before committing.

## Acceptance criteria

See frontmatter AC1–AC6.

## Constraints & risks

See frontmatter `constraints_risks`.

## Proof record

- AC1 pass: `command-code mcp list` shows context-mode (stdio, user, enabled); `hermes mcp list` shows context-mode enabled with 9/9 tools.
- AC2 pass: `context-mode doctor` reports PASS for every native agent on PATH (codex, vscode, kiro, pi, opencode); the only WARN is `hook-seen: not seen yet, run one tool call`. Command Code and Hermes are not native context-mode adapters, so their registration is an MCP-server entry, verified by each host's own `mcp list`/`mcp test`.
- AC3 pass: `skills/ctx-{doctor,stats,upgrade}`, `plugins/context-mode/`, `mcp/commandcode.json` (with context-mode), `hooks/context-mode*.json`, extraction-log rows.
- AC4 pass: inventory scan over every agent home; 959 new skill folders copied (deduped by name + content), 7 plugin dirs, 1 refreshed extension manifest. Vendor/IDE trees excluded per the archive's conventions.
- AC5 pass: README header counts regenerated (1469 log entries, 341 identical, 22 dropped, 1 replaced; 1189 skill folders) and table rows added.
- AC6: secret-shaped scan of the changed tree found only documented placeholders (`AKIAIOSFODNN7EXAMPLE`, an `.env.example`, a README key-format example). MCP configs are key-redacted. `git status` shows only the run file plus another session's concurrent run file.

## Monitor

- URL: http://localhost:4173
- PID: 42011 (`kill 42011` to stop)
- Envelope: docs/automation/runs/context-mode-install-and-reextract-2026-12-16.md

## Approval record

Approved by human: giangvincent — 2026-12-16T22:20:00Z — "approve" (explicit approval of the plan in docs/automation/runs/context-mode-install-and-reextract-2026-12-16.md, given in chat)
