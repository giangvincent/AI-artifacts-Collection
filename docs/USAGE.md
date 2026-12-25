# How to Use This Repository

Practical guide to navigating, installing, running, and extending `AI Skills · Extensions · Plugins`.

---

## 1. What this repo is (and is not)

This repository is a **portable artifact collection and provenance archive** gathered from the AI coding agents installed on this machine (Command Code, Codex, Claude Code, Gemini CLI, Cursor, Pi, Hermes, Continue, Kiro, Merlin, BMAD, and others).

- **What it is**: a single, deduplicated, secret-free source of truth for skills, plugins, subagents, mods, MCP templates, hooks, rules, and instructions, with full source provenance in [`extraction-log.tsv`](../extraction-log.tsv).
- **What it is not**: a live mirror of `~/` dotfiles. Per [ADR-0001](./adr/0001-frozen-archive-with-drift-report.md), archived files preserve provenance; live machine state and drift are tracked in [`docs/AUTOMATIONS.md`](./AUTOMATIONS.md).

---

## 2. Repository map

| Path | Contains | How to use it |
|---|---|---|
| `skills/` | One folder per skill (`SKILL.md` + optional `scripts/`, `references/`, `templates/`, `assets/`) | Copy selected skill folders into your agent's skills directory |
| `plugins/` | Multi-file plugin archives (manifests, hooks, agents, source, docs) | Install via your host's plugin manager (e.g. `cmd plugins add`) or use as reference |
| `agents/` | Custom subagent Markdown definitions | Copy into `~/.commandcode/agents/` (or your host's agent dir) |
| `mods/` | Command Code TypeScript mods (`*.ts`) | Copy into `~/.commandcode/mods/` (auto-loaded on next session) |
| `mcp/` | Redacted MCP server config snapshots | Reference / rebuild checklist — edit paths & secrets before installing |
| `hooks/` | Hook configs and shell scripts per host | Merge into your agent's settings file (schemas differ by host) |
| `rules/` | Non-executing rules (`*.rules`, `*.mdc`) | Copy into the target host's rules directory |
| `instructions/` | Standing memory files (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `RTK.md`) | Use selectively as templates; strip personal machine paths |
| `extensions/` | Editor extension ID lists (Cursor, Windsurf, VS Code, Antigravity) | Reinstall list for IDE extensions |
| `manifests/` | Skill lockfiles and agent store metadata | Provenance record |
| `docs/` | Guides (`USAGE.md`, `WORKFLOWS.md`, `AUTOMATIONS.md`, `specs/`, `adr/`, `agents/`) | Read the guide that matches your task |
| `extraction-log.tsv` | Tab-separated provenance for every imported artifact | Check where any skill/plugin came from and whether it was renamed |
| `PORTABILITY.md` | Portability & team-shareability audit | Check before sharing artifacts with a team or new machine |
| `GLOSSARY.md` | Canonical definitions (`skill`, `plugin`, `mod`, `hook`, `rule`, etc.) | Keeps terminology consistent across docs |

### Which doc to read

| Question | Read |
|---|---|
| "How do I install, use, or add things to this repo?" | [`docs/USAGE.md`](./USAGE.md) (this file) |
| "Which installed skills should I combine for a coding task?" | [`docs/WORKFLOWS.md`](./WORKFLOWS.md) |
| "What automations run on this machine, and how are they wired?" | [`docs/AUTOMATIONS.md`](./AUTOMATIONS.md) |
| "Which artifacts are safe to share with a team or copy to a new machine?" | [`PORTABILITY.md`](../PORTABILITY.md) |
| "What do terms like mod, hook, plugin, and skill mean here?" | [`GLOSSARY.md`](../GLOSSARY.md) |
| "What specs govern `/agent-loop` and `/verify`?" | [`docs/specs/verified-agent-loop.md`](./specs/verified-agent-loop.md), [`docs/specs/automation-loop.md`](./specs/automation-loop.md) |

---

## 3. Installing artifacts into AI agents

Do **not** copy all 1,192 skills at once — loading hundreds of overlapping skills creates name collisions and bloats every session's skill catalog. Pick only the skills and plugins you need.

### 3.1 Command Code (`cmd`)

**Skills (global, all projects):**

```bash
cp -R skills/<skill-name> ~/.commandcode/skills/
```

**Skills (shared across Command Code, Claude Code, Codex, Gemini, and Cursor):**

```bash
cp -R skills/<skill-name> ~/.agents/skills/
```

Command Code auto-discovers `.agents/skills/` and `~/.agents/skills/` (with `.commandcode/skills/` taking priority on name conflicts).

**Agent Plugins:**

```bash
cmd plugins add ./plugins/<plugin-name>
cmd plugins list
```

Note: `cmd plugins add` implements the **Agent Plugins 1.0.0** spec (`plugin.json` at root + `mcp.json` + `skills/`). Upstream Claude Code plugins that only have `.claude-plugin/plugin.json` are rejected until ported to root `plugin.json`.

**Mods (TypeScript extensions):**

```bash
cp mods/<mod>.ts ~/.commandcode/mods/
cmd mods list
```

**MCP servers:**

```bash
cmd mcp add --scope user <name> -- <command> [args...]
# or from a JSON snippet (fill in local paths/secrets first):
cmd mcp add-json --scope user <name> '<json>'
cmd mcp list
```

**Hooks & custom subagents:**

- Subagents: copy `<agent>.md` into `~/.commandcode/agents/` (live on next turn, no restart).
- Hooks: merge into `~/.commandcode/settings.json` under `"hooks"`. Command Code supports four events — `SessionStart`, `PreToolUse`, `PostToolUse`, `Stop` (no `SessionEnd`) — and matches `PreToolUse`/`PostToolUse` against uppercase display names (`SHELL`, `READ`, `WRITE`, `EDIT`) or omits `matcher` to match all tools.

### 3.2 Other hosts

| Host | Skills | Plugins / Extensions | Hooks & MCP |
|---|---|---|---|
| **Cross-agent hub** | `cp -R skills/<name> ~/.agents/skills/` | `~/.agents/plugins/` | — |
| **Claude Code** | `~/.claude/skills/` or `.claude/skills/` | `.claude-plugin/plugin.json` | `~/.claude/settings.json`, `.mcp.json` |
| **Codex** | `~/.codex/skills/` | `~/.codex/plugins/` | `~/.codex/config.toml` (`[mcp_servers.*]`), `~/.codex/hooks.json`, `~/.codex/rules/` |
| **Gemini CLI** | `~/.gemini/skills/` | — | `~/.gemini/settings.json` (`mcpServers`, `hooks`) |
| **Cursor** | `~/.cursor/skills/` | `~/.cursor/plugins/` | `~/.cursor/mcp.json`, `~/.cursor/rules/*.mdc` |
| **Pi** | `~/.pi/agent/skills/` | `~/.pi/agent/extensions/*.ts` | `~/.pi/agent/mcp.json` |

### 3.3 Common host-compatibility pitfalls

- **Hook payloads differ by host.** Command Code's `read_file` sends `tool_input.absolute_path`, whereas Claude Code's `Read` sends `tool_input.file_path`. Always verify hook field names in [`docs/AUTOMATIONS.md`](./AUTOMATIONS.md#52-the-payload-schema-problem-why-hooks-are-not-portable) before wiring cross-host hooks.
- **Do not run `/setup-pstack` in Command Code.** It rewrites `~/.cursor/rules/pstack-models.mdc` with Cursor-format slugs that Command Code rejects. Use [`rules/pstack-models.mdc`](../rules/pstack-models.mdc) and `agents/poteto-agent.md` instead (details in [`docs/WORKFLOWS.md`](./WORKFLOWS.md#pstack-it-runs-but-its-model-defaults-do-not)).
- **Skill name collisions.** Built-in slash commands take priority over skills in Command Code (for example, `/learn` opens the Command Code browser learn hub, so autoharness's skill runs as `/skill:learn` or `/autoharness-learn`). Invoke any shadowed skill with `/skill:<name>`.

### 3.4 Quick bootstrap on a fresh machine

```bash
git clone git@github.com:giangvincent/AI-artifacts-Collection.git
cd AI-artifacts-Collection

# 1. Shared universal engineering skills (see PORTABILITY.md for the full list)
for s in tdd code-review diagnosing-bugs codebase-design domain-modeling spec-driven-development karpathy-guidelines verify; do
  cp -R "skills/$s" ~/.agents/skills/
done

# 2. Command Code mods
mkdir -p ~/.commandcode/mods && cp mods/*.ts ~/.commandcode/mods/

# 3. Command Code plugins (Agent Plugins 1.0.0 layout)
cmd plugins add ./plugins/autoharness

# 4. Rebuild MCP servers from docs/AUTOMATIONS.md (live commands, not archived redacted configs)
cmd mcp add --scope user playwright -- npx -y @playwright/mcp@latest
```

---

## 4. Finding and choosing skills

With 1,192 skill folders in `skills/`, use targeted lookup instead of browsing the directory:

**Search by keyword in skill names or descriptions:**

```bash
# By folder name
ls skills | grep -i "review"

# By frontmatter description
grep -rn "description:" skills/*/SKILL.md | grep -iE "playwright|pdf|security|diagram" | head -20
```

**Follow the curation guides:**

- **Daily coding workflows** → [`docs/WORKFLOWS.md`](./WORKFLOWS.md) maps the main stacks onto everyday work:
  - *Team / durable work*: Matt Pocock pipeline (`/grill-with-docs`, `/to-spec`, `/to-tickets`, `/implement`, `/tdd`, `/code-review`, `/diagnosing-bugs`).
  - *Solo / high-rigour work*: `pstack` (`/poteto-mode`, `/architect`, `/arena`, `/swarm`, `/interrogate`, `/blast-radius`).
  - *Proof-gated completion*: Verified agent loop bundle (`/agent-loop` + `/verify`).
  - *Rule of thumb*: pick one flow per session; treat the remaining specialized skills as on-demand vocabulary.
- **Team sharing vs personal-only** → [`PORTABILITY.md`](../PORTABILITY.md#filter-2--which-artifacts-can-the-whole-dev-team-apply) splits universal engineering skills from personal preferences (`caveman*`, `ponytail`, `laya-*`, `paseo*`, `merlin-*`) that should not be pushed to a shared team repo.

---

## 5. Using bundled plugins and workflows

### `autoharness` (self-learning skill layer)

Archived in `plugins/autoharness/` (Command Code Agent Plugins 1.0.0 port + upstream `.claude-plugin/`):

- **Distill lessons on demand**: run `/autoharness-learn` or `/skill:learn` in a Command Code session. Proposed changes land after the turn's `Stop` hook validates and writes them into `.commandcode/skills/` (project) or `~/.commandcode/skills/` (global), leaving hand-written skills untouched.
- **Automatic background learning**: `SessionStart`, `PreToolUse`, and `Stop` hooks watch tool activity and trigger reflection every `AUTOHARNESS_REFLECT_EVERY_N` tool calls (default `50`).
- **Tunable env vars**: `AUTOHARNESS_REFLECT_EVERY_N`, `AUTOHARNESS_CONSOLIDATE_EVERY_N`, `AUTOHARNESS_SKILL_PREFIX`, `AUTOHARNESS_DISABLE_GLOBAL`, `AUTOHARNESS_NOTIFY=desktop`.
- **Inspecting state & paper trail**:
  ```bash
  ls -la .commandcode/autoharness/       # project counters, intents, runs, snapshots
  cat .commandcode/skills/<name>/.ledger.jsonl
  cat .commandcode/skills/<name>/.sidecar.json
  ```

### `floorplan` (interactive codebase map)

Archived in `plugins/floorplan/` and `skills/floorplan/`. Install into Command Code with `cmd skills add haydenschmitty/floorplan --skill floorplan --global` (Node 18+, zero deps; the in-map Ask bar expects `claude` or `codex` CLI).

### `pstack` (62-skill engineering stack)

Archived in `plugins/pstack/`, with 62 skills hoisted into `skills/` and Command Code subagents in `agents/poteto-agent.md` and `agents/generalPurpose.md`. Point Command Code at `~/.commandcode/pstack/skills` and `~/.commandcode/pstack/automations/benny/skills` in `~/.commandcode/settings.json` if installing the full stack so relative doc links resolve.

### Verified agent loop bundle

Orchestrator `skills/agent-loop/SKILL.md` (`/agent-loop`) + Prove skill `skills/verify/SKILL.md` (`/verify`). Specs live in [`docs/specs/verified-agent-loop.md`](./specs/verified-agent-loop.md) and [`docs/specs/automation-loop.md`](./specs/automation-loop.md). Use when work must pass explicit build/prove/judge gates and a human-approved merge gate instead of stopping at "looks done".

### `unslop-text` (prose tightening + fidelity check)

Imported in `skills/unslop-text/` (from `~/.agents/skills/unslop-text/`). Rewrites padded/stiff English prose, UI strings, and docs while verifying that numbers, code blocks, links, names, and negations stay intact. Requires Node for `scripts/unslop.mjs`.

---

## 6. Adding new skills and plugins to this repo

Follow the repository's flat layout and provenance conventions when importing a new skill or GitHub plugin:

1. **Check for collisions first.**
   ```bash
   ls skills | grep -i "<candidate-name>"
   ```
   If a skill with that name already exists (e.g. `learn`, `tdd`, `teach`, `build`), pick a prefixed name matching the folder name (`autoharness-learn`, `pstack-tdd`, `briefproof-build`) and update `name:` inside its `SKILL.md` frontmatter to match the folder name.

2. **Copy the skill folder (dereferencing symlinks).**
   ```bash
   cp -RL /path/to/source-skill skills/<skill-name>
   ```
   Verify `skills/<skill-name>/SKILL.md` exists, starts with valid YAML frontmatter (`name` matches the folder name, `description` is non-empty), and contains no secrets.

3. **Archive multi-file plugins (optional, for non-trivial repos).**
   ```bash
   mkdir -p plugins/<plugin-name>
   # Copy manifests, hooks, agents, src/, docs/, LICENSE — NEVER .git/, __pycache__/, .pytest_cache/, or runtime state
   ```
   Verify no credentials, `.env` files, or absolute personal paths leaked in.

4. **Record provenance in `extraction-log.tsv`.**
   Append one tab-separated line per artifact (keep existing rows untouched):
   ```tsv
   skills	<skill-name>	copied	github (<owner>/<repo>)	short note
   plugins	<plugin-name>	copied	github (<owner>/<repo>)	version, license, layout note
   ```

5. **Update `README.md`.**
   - Add the skill row to the `## Skills` table (alphabetical) and any plugin row + short section under `## Plugins`.
   - Recount `skills/` folders and `extraction-log.tsv` rows so the header numbers match disk state.

6. **Verify before committing.**
   ```bash
   git status -sb
   grep -rnE "(ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|BEGIN.*PRIVATE KEY)" plugins/<name> skills/<name> || true
   ```
   Review the diff and commit only the files belonging to your import.

---

## 7. Guardrails

- **Never commit secrets.** `.gitignore` blocks common credential files (`auth.json`, `.env`, `*.key`, `*.pem`, OAuth JSON), but always grep new imports for hardcoded tokens or private keys.
- **Keep provenance intact.** Do not bulk-overwrite archived snapshots from 2026-11-17 just because the live machine moved; record live differences in the drift table in [`docs/AUTOMATIONS.md`](./AUTOMATIONS.md).
- **Keep runtime state out of git.** Exclude `.git/`, `__pycache__/`, `.pytest_cache/`, `.commandcode/autoharness/`, `node_modules/`, and session logs when archiving plugins or skills.
- **Respect active branches.** Before adding files on a feature branch, run `git status -sb` so you do not sweep unrelated in-progress edits into your commit.
