---
name: repo-to-agents
description: Port an agent-artifact repo into every AI agent detected on this machine. Use when given a GitHub repo URL or local repo path containing skills, agents, commands, rules, hooks, MCP configs, or scripts. Auto-detects the repo link/path from the message, inventories artifacts, installs/adapts them into each agent's native skills/config folders, and writes a human-readable install doc.
argument-hint: "[repo-url-or-path]"
---

# Repo to Agents

Turn a source repository of agent artifacts into installed, usable assets across the AI agents present on this machine. The user pastes a repo link or path; you do the rest.

## 1. Resolve the source repo

- Auto-detect the repo source from `from a repo, analyze, research and install to all AI Agent, leave some docs for human read and use what mentioned in the repo` or the conversation: a GitHub/GitLab URL, a `git@...` URL, or a local filesystem path.
- If the argument is a URL, clone it to a temp dir (`/tmp/agent-repo-<name>`; reuse/refresh if it already exists). If it is a local path, use it directly.
- Record the exact source (URL/path) and commit SHA (`git rev-parse HEAD`) for the doc.

## 2. Inventory artifacts

Scan the repo (read-only) and list what it contains. Look for these artifact types:

| Type | Common locations |
|---|---|
| skills | `skills/<name>/SKILL.md`, `.agents/skills/`, `.claude/skills/` |
| agents/subagents | `agents/*.md`, `.claude/agents/` |
| commands | `commands/*.md`, `.claude/commands/` |
| rules/instructions | `rules/`, `.cursor/rules/`, `AGENTS.md`, `CLAUDE.md` |
| hooks | `hooks/`, `hooks.json`, `settings.json` hook blocks |
| MCP configs | `mcp.json`, `mcp-configs/`, `.mcp.json` |
| scripts/manifests | `scripts/`, `install.sh`, manifests, package metadata |

For each artifact capture: name, path, type, and a one-line purpose (from frontmatter `description`/heading). Note anything machine-specific or secret-bearing (tokens, absolute paths) — never copy secrets.

## 3. Detect installed AI agents

Detect by checking which home/config dirs exist on this machine (do not assume). Check at least:

| Agent | Detect | Native skill dir | Other native dirs |
|---|---|---|---|
| Command Code | `~/.commandcode/` | `~/.commandcode/skills/<name>/` | `~/.commandcode/agents/`, `~/.commandcode/commands/` |
| Hermes | `~/.hermes/` | `~/.hermes/skills/<category>/<name>/` | `~/.hermes/` (honor existing layout) |
| Claude Code | `~/.claude/` | `~/.claude/skills/<name>/` | `~/.claude/agents/`, `~/.claude/commands/` |
| Codex | `~/.codex/` | `~/.codex/skills/<name>/` | `~/.codex/` (honor existing layout) |
| Gemini CLI | `~/.gemini/` | `~/.gemini/skills/<name>/` or extensions | `~/.gemini/` |
| Cursor | `~/.cursor/` | `~/.cursor/skills/<name>/` | `.cursor/rules/` (project) |
| Shared Agent Skills | `~/.agents/skills/` exists or requested | `~/.agents/skills/<name>/` | — |

Also detect project-local targets inside the current workspace (`.commandcode/skills/`, `.agents/skills/`, `.claude/`, `.cursor/`) when relevant. Only install to targets that exist or whose parent agent is clearly present.

## 4. Map, adapt, and install

For each detected agent, install artifacts into its native form:

- **Skills** (a dir containing `SKILL.md`): copy the skill dir into the agent's skills folder. Preserve the dir name = frontmatter `name`. Skip if an identical name already exists and content is the same; if it exists but differs, keep the existing one and record a collision (do not overwrite silently). Never bulk-install with a tool that pulls wrong subtrees; copy the exact skill dirs.
- **Agents/subagents**: install only where the agent has a native agent loader (e.g. Command Code `~/.commandcode/agents/`). If the agent has no agent loader but has skills (e.g. Hermes), convert to a skill under a clear category (e.g. `ecc-agents/<name>/SKILL.md`) preserving the body and provenance.
- **Commands**: install only where natively supported (e.g. Command Code `~/.commandcode/commands/`). Otherwise convert to a skill or record as skipped with reason.
- **Rules/hooks/MCP/scripts**: install only when the target's format is known and compatible; otherwise record as skipped with a concrete reason (no blind copy of incompatible formats). Never copy secrets; redact or skip secret-bearing config.
- **Adaptation**: when formats differ, make the smallest honest adaptation (fix frontmatter name/description, map obvious tool/field names) and note it. If an artifact depends on another runtime's orchestration and cannot be made honest, skip it and record why.

Prefer idempotent, non-destructive actions: create dirs as needed, do not overwrite existing different files without recording a collision.

## 5. Write the human-readable doc

Write a markdown doc so a human can see what happened and how to use it. Default location: `docs/agent-repo-installs/<repo-name>-install.md` in the current workspace (create the folder if needed), unless the user specifies another path.

Include:
- Source repo (URL/path) and commit SHA/date.
- Detected agents and the target folders used.
- A table per artifact type: `name | action (installed/adapted/skipped/collision) | targets | notes/how to use`.
- Any skipped items with reasons, collisions, and manual follow-ups.
- A short “How to use” section pointing at the key installed skills/commands/agents by name.

## 6. Report

Reply with a compact summary: source + commit, agents detected, counts installed/adapted/skipped/collisions per type, the doc path, and the main manual follow-ups. Do not paste the whole doc into chat.
