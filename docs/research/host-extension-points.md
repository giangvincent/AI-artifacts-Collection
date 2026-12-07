# Host extension points for phase-runner adapters

Research for [Research host extension points for phase-runner adapters](https://github.com/giangvincent/AI-artifacts-Collection/issues/22), child of [Automation loop engineering: phase runner + machine-readable envelope over verified-agent-loop](https://github.com/giangvincent/AI-artifacts-Collection/issues/16).

Question: what host extension points exist for a phase runner across Command Code, Claude Code, and Codex (hooks, mods, skills, commands, automation surfaces), and which can drive a multi-phase loop (invoke skills, gate on approval, run checks, merge) versus require manual invocation.

Non-normative adapter notes only; the portable core contract (verified-agent-loop P1–P5) is untouched. Sources: local `docs/AUTOMATIONS.md` (machine-verified 2026-11-25) plus the primary docs linked at the end.

## Summary: can a host drive a multi-phase loop unattended?

| Host | Best surface for a phase runner | Invoke skills auto? | Gate on approval (P4) | Run checks | Merge | Unattended? |
|---|---|---|---|---|---|---|
| Command Code | Mods (in-process) + hooks + `/loop`/cron | Model-invoked skills by context; slash commands manual | Block only (exit 2); no inline `ask` | Yes (hooks/mods run commands) | Manual (`gh`) unless mod automates | No — cron is in-session only; no daemon |
| Claude Code | Hooks (richest events) + routines + subagents | Model-invoked skills by context; `/name` manual | Yes — `ask` holds inline | Yes | Manual/cloud PR only; merge gated | Yes — cloud routines (schedule/GitHub/API) |
| Codex | Automations (desktop/cloud) + hooks + rules | Via `$skill-name` in prompt; manual otherwise | No — `ask` parsed but unsupported; deny only | Yes | Draft PR via rules; merge gated | Yes — desktop (machine on) or cloud (no local folder) |

No host supports an unattended *merge*; merge stays a one-way door requiring approval on all three (P4). All three can automate build → test → prove → judge and open (draft) PRs.

## Command Code

Extension surface is the richest *in-process* API; automation is the weakest (no daemon).

- **Mods** (`~/.commandcode/mods/*.ts`, auto-discovered, no build): six kinds — `tool` (expose functions to the agent loop), `command` (slash commands like `/review`), `hook` (lifecycle intercept: `transformInput`, stop), `provider` (LLM routing), `renderer` (status line/UI), `flag` (toggles). A mod can register a stop hook that nudges continuation (e.g. `cmd-mod-jev-nudge`), so a mod *can* keep a phase loop moving, but only within a live session. Mods are the only host surface that can add a slash command, custom renderer, or status line.
- **Hooks** (`~/.commandcode/settings.json`): only four events — `PreToolUse` (can block), `PostToolUse` (advisory), `Stop` (forces revision, max 3 retries), `SessionStart` (context injection). Matchers are lowercase tool ids (`shell`, `read`, `write`, `edit`). Exit codes: `0` parse stdout, `2` block/retry, else non-blocking. Hooks are skipped in plan mode. **No `UserPromptSubmit`, `PermissionRequest`, or ask-prompt** — gating is block-or-retry only.
- **Skills**: model-invoked by context or slash-invoked; `disable-model-invocation: true` makes a skill manual-only (used by `/verify`). Portable: same `SKILL.md` convention as Claude Code.
- **MCP servers**: 4 (user/project/local scopes; `local` > `project` > `user`).
- **Scheduled jobs**: in-session only. `cron_create`/`cron_list`/`cron_delete` + `/loop`; durable jobs live in `~/.commandcode/cron/jobs.json` but the scheduler runs inside a live `cmd` process (not a daemon). Recurring jobs expire after 7 days; cap 50. No `cmd cron` CLI. Kill switches: `COMMANDCODE_DISABLE_CRON`, `COMMANDCODE_DISABLE_DURABLE_CRON`.
- **Subagents**: `~/.commandcode/agents/*.md` (`background`, `reasoningEffort`, `tools`); usable for an isolated judge.

Phase-runner fit: best for *interactive* multi-phase loops driven by the model plus Stop-revision hooks and mods; weakest for unattended runs (no daemon, no cloud routine, no ask-prompt).

## Claude Code

Richest hook + automation surface; best for gating and isolation.

- **Hooks** (`~/.claude/settings.json`): events include `PreToolUse`, `PostToolUse`, `Stop`, `SessionStart`, `UserPromptSubmit`, `PermissionRequest`, `PreCompact`/`PostCompact`, `SubagentStart`/`SubagentStop`, `SessionEnd`, etc. Can **allow / deny / ask** and rewrite input (`updatedInput`); `ask` shows an inline hold. This is the only host of the three that supports an inline approval prompt, which maps directly to P4 one-way-door gates. Hooks run even under `--dangerously-skip-permissions` (prompts removed, hooks kept).
- **Skills**: model-invoked or `/name`; `disable-model-invocation: true` for manual-only. Subagents for fresh-context isolation (judge).
- **MCP servers**: configured via `claude mcp add` (local file); cloud routines only see **claude.ai connectors**, not local MCP — a common breakage point.
- **Routines (cloud scheduled tasks)**: saved jobs running in Anthropic's cloud without the laptop. Triggers: **Schedule** (presets/custom cron in UTC, min hourly, no more frequent than 1/hour), **GitHub event**, **API**. Fresh clone of default branch per run; pushes to `claude/`-prefixed branches; uses skills committed to the repo; connectors attached. Best unattended driver, but no mid-run approval and no local folder.
- **Desktop scheduled tasks / `/loop`**: need the machine on.
- **Subagents**: fresh isolated sessions — the natural implementation of P3's isolated judge (and `non-isolated` fallback labeling).

Phase-runner fit: strongest for *gated* loops (inline `ask` holds) and *unattended* loops (cloud routines + committed skills); judge isolation via subagents.

## Codex

Strongest unattended automation via worktrees/rules; weakest approval story.

- **Hooks** (`~/.codex/hooks.json` or `[hooks]` in `config.toml`): 14 events (`PreToolUse`, `PermissionRequest`, `PostToolUse`, `PreCompact`, `PostCompact`, `UserPromptSubmit`, `SubagentStop`, `Stop`, `PreModelRequest`, `PostModelRequest`, `Interrupt`, `SessionStart`, `SubagentStart`, `SessionEnd`). `PreToolUse` covers shell (as `Bash`), `apply_patch` (also `Edit`/`Write`), MCP tools, other local function tools; **hosted tools (web search) never fire a hook**. Can **deny** (JSON or exit 2) and, per docs, `allow` + `updatedInput` (flaky on tested builds — verify). **`ask` is parsed but not supported** → no mid-run approval; a held call becomes a block. Async hooks (`async: true`) are observe-only and cannot enforce. Non-managed hooks require trust (hash-based; re-trust after edit). Enterprise: `allow_managed_hooks_only`.
- **Skills**: `.agents/skills/` (repo) or `~/.codex/skills/`; invoked in prompts via `$skill-name`. Automations call skills by name.
- **Rules** (`~/.codex/rules/*.rules`, `.rules` DSL): pre-approve commands (`prefix_rule`) so unattended runs don't stall on approval (e.g. `git commit`, `gh pr create --draft`). `codex execpolicy check` to test.
- **MCP servers**: 6+ in `config.toml`; automations can use MCP (e.g. read-only endpoints).
- **Automations (scheduled tasks)**: created only in the **ChatGPT desktop app or web** — the CLI has no `automations` subcommand/config key. Desktop runs need the computer on and the project on disk (use worktrees + setup script + `.worktreeinclude`); cloud runs have no local folder/worktree but can use connected tools/skills/plugins. Cadence: schedule or minute-based intervals inside a chat; project-scoped tasks use RRULE. Sandbox: `workspace-write` (recommended), network off by default; `.git` read-only inside workspace-write so commits need rules.
- **Unattended exec**: `codex exec --sandbox workspace-write` (and `-c sandbox_workspace_write.network_access=true`); `--full-auto` deprecated. Hooks fire in sandboxed modes.
- **Subagents**: `spawn_agent` (matches `Agent`) for isolated work.

Phase-runner fit: best for *unattended draft-PR loops* (worktrees + rules + skills + automations); approval story is deny-and-retry/external, not inline holds.

## Cross-host implications for the phase runner (non-normative)

1. **Skill invocation is not uniform.** Command Code/Claude Code skills are context-invoked or slash-invoked; Codex automations invoke via `$skill-name` in the prompt. A portable runner must treat "invoke skill" as a prompt-level action in Codex and a tool/context action elsewhere.
2. **P4 gating differs by host.** Only Claude Code supports inline `ask` holds. Command Code and Codex must implement one-way doors as hard blocks (exit 2 / deny) with an external approval step, or route approval through a mod/MCP. The portable policy (classification, gate card, approval flow) stays host-agnostic; only the runtime hard-block is an adapter.
3. **Judge isolation is available on all three** via subagents (Command Code `agents/`, Claude Code subagents, Codex `spawn_agent`), so P3's fresh-session preference and `non-isolated` fallback labeling are implementable everywhere.
4. **Unattended merge is unsupported anywhere** — merge remains a one-way door requiring human approval; automations should open draft PRs only (mirrors the verified-agent-loop P4 stance and the Codex automation convention "never merge").
5. **No host provides envelope concurrency control.** The machine-readable envelope under concurrent operators needs its own append/lock protocol; not provided by any extension surface here (future ticket).
6. **Scheduling durability:** only Claude Code routines and Codex cloud automations survive a closed laptop; Command Code cron and Codex desktop automations require a live process/machine. A phase runner that must fire on a schedule should target the cloud surfaces.

## Sources

- Local: `docs/AUTOMATIONS.md` (machine-verified 2026-11-25) — hosts, hooks, mods, MCP, cron, automations.
- Local: `docs/specs/verified-agent-loop.md` — P1–P5 invariants and adapter boundary (§4.8, §4.12, §6).
- Command Code mods API: DeepWiki "Mod Kinds & ModApi Capabilities" and "Submitting & Installing Mods" (CommandCodeAI/command-code) — https://deepwiki.com/CommandCodeAI/command-code/2.2-mod-kinds-and-modapi-capabilities
- Claude Code skills: https://code.claude.com/docs/en/skills
- Claude Code routines: Interfere guide "How to set up Claude Code routines" (Nov 17, 2026) — https://interfere.com/guides/claude-code-routines
- Codex hooks: agenticcontrolplane "Codex Hooks: hooks.json, Every Event, and a Working Example" (Nov 14, 2026) — https://agenticcontrolplane.com/blog/codex-cli-hooks-reference
- Codex automations: Interfere guide "Codex automations: how they work and how to set one up" (Nov 17, 2026) — https://interfere.com/guides/codex-automations
- Claude Code hooks community references: https://www.ksred.com/claude-code-hooks-a-complete-guide-to-automating-your-ai-coding-workflow/