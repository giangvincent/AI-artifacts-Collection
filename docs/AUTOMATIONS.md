# Automations: What Runs, What It Does, How to Set It Up

> **Which skill for which job?** See [`docs/WORKFLOWS.md`](./WORKFLOWS.md) — the map of
> installed skills onto everyday work flows.
>
> **Which of these are portable?** See [`PORTABILITY.md`](../PORTABILITY.md) — tiering by
> what survives a fresh machine.
>
> **What do the words mean?** See [`GLOSSARY.md`](../GLOSSARY.md).
>
> **Automation loop bundle (non-runtime).** Portable skill/spec layer over the
> verified-agent-loop bundle — machine-readable envelope, phase runner, merge phase,
> self-improvement. Spec [`docs/specs/automation-loop.md`](./specs/automation-loop.md);
> workflows [`docs/WORKFLOWS.md`](./WORKFLOWS.md). Not inventoried here: it is not a
> runtime automation.

This document covers the **runtime layer**: the things that execute on their own —
mods, hooks, MCP servers, scheduled jobs. Skills, rules, instruction files and
plugins are deliberately excluded; they have their own homes.

Three things are tracked for every automation, because they answer different
questions:

| | Question it answers |
|---|---|
| **Spec** | What is this, and what does it do step by step? |
| **Live** | What is its state on this machine right now? |
| **Drift** | How does that differ from what this repo archived on 2026-11-17? |

Verified against this machine on **2026-11-25**. The archive is frozen on purpose —
see [ADR-0001](./adr/0001-frozen-archive-with-drift-report.md).

**Live status vocabulary**

| Status | Meaning |
|---|---|
| `WORKING` | Installed and running. |
| `BROKEN` | Installed, but cannot function (dead path, engine down). |
| `DEGRADED` | Runs, but in a reduced mode. |
| `DORMANT` | Installed but inactive — needs a trigger or a config change. |
| `NOT INSTALLED` | The capability exists on this machine but is not wired up. |

---

## 1. The map: one capability, six hosts

The most useful thing to know before the detail: **rtk (the shell-output compressor)
is wired four different ways**, and **graphify (the code knowledge graph) has a
different hook on every host that supports one**.

| Capability | Command Code | Codex | Gemini | Claude Code | pi | Cursor |
|---|---|---|---|---|---|---|
| **rtk** compresses shell output | mod `rtk.ts` | hook `rtk hook codex` | hook `rtk hook gemini` | hook `rtk hook claude` | extension `rtk.ts` | — |
| **graphify** guards tool use | hook `hook-guard search` | hook `hook-check` | hook `hook-guard gemini` | 2 hooks (`search`, `read`) | — | — |
| **MCP servers** | 4 | 6 | 2 | 0 | 1 | 0 |
| **Mods / extensions** | 4 mods | — | — | — | 2 extensions | 19 skills + 2 plugins |
| **Scheduled jobs** | mechanism only | ChatGPT web/app only | — | — | — | Cursor Automations (not used) |

**Reading this table:** the same capability rarely has the same mechanism twice.
That is not inconsistency — each host offers a different extension surface, and
the one thing you cannot assume is that a hook written for one host will work on
another. Their payload schemas differ (see §4.1).

---

## 2. Command Code

Command Code is the only host with a **plugin API** — the `ModApi` surface from
`@commandcode/harness`. It is the only host where you can add a slash command, a
custom renderer, or a status line.

### 2.1 Mods (4) — `WORKING`

Mods are **auto-discovered**. Any `*.ts` file in `~/.commandcode/mods/` loads at
startup with no registration, no build step, and no settings entry.

| Mod | Purpose | Live status |
|---|---|---|
| `account-usage.ts` | Live billing/usage in the status line | `WORKING` |
| `ponytail.ts` | Injects a lazy-senior-dev ruleset into every session | `WORKING` |
| `rtk.ts` | Rewrites every shell command through `rtk` | `WORKING` |
| `usage.ts` | Per-session token accounting + `/tokens` | `WORKING` |

Verify with `cmd mods list` — all four currently show `user` scope.

#### `account-usage.ts`

**Purpose.** Show what you are spending against your plan limits without leaving
the chat.

**Steps, on every session start and every turn:**
1. Read `~/.commandcode/auth.json` → `apiKey`.
2. In parallel, `GET /alpha/billing/credits` and `GET /alpha/billing/subscriptions`
   with header `x-api-key`. Base URL `https://api.commandcode.ai`
   (override with `COMMANDCODE_API_BASE_URL`). 10 s timeout.
3. `GET /alpha/usage/summary?since=<currentPeriodStart or now-30d>`.
4. Render a status line: `⚡ 5h $x/$y · wk … · mo …`, yellow at ≥80 % of a limit,
   red at ≥95 %.
5. `/current-usage` forces a refresh and opens a full report with bar meters and
   "resets in 2h 5m".

**Setup.** Copy the file, or use the CLI:

```bash
cp mods/account-usage.ts ~/.commandcode/mods/
# or, from a package or repo:
cmd mods add -g owner/repo
```

**Notes.** Refreshes are throttled: 60 s minimum gap on session start, 300 s on
turn start, with a single-flight guard. `onSessionEnd` clears the status line.

#### `ponytail.ts`

**Purpose.** Inject a fixed engineering ruleset (YAGNI ladder, shortest-diff rules,
`ponytail:` ceiling comments, one runnable check rule) into every session's system
prompt, at four intensity levels.

**Steps, on every session start and every turn:**
1. Read the persisted level from `cmd.session.getCustomEntries({customType: 'ponytail/mode'})`.
   Default `full`.
2. If level ≠ `off`, fetch the ruleset from
   `https://raw.githubusercontent.com/DietrichGebert/ponytail/main/AGENTS.md`
   (2.5 s timeout, **once per session**).
3. On fetch failure or offline, fall back to the copy **vendored inside the mod**.
4. Prepend `HEADER + level note + ruleset` to the system prompt.
5. `/ponytail lite|full|ultra|off` validates the argument, persists it, and
   confirms.

**Setup.** `cp mods/ponytail.ts ~/.commandcode/mods/`

**Note.** This mod and the `ponytail` *skill* are different things. The skill is a
one-shot pass over a diff; the mod is standing style. Both are installed.

#### `rtk.ts`

**Purpose.** Make every shell command go through `rtk`, which rewrites known
commands to condensed equivalents (`git status` → `rtk git status`) so the model
reads far fewer tokens.

**Steps, on every `shell_command` tool call:**
1. Check `input.command` is a string and `input.args` (if present) is `string[]`.
2. Run `rtk rewrite -- <command> [args]` with the session cwd.
3. If exit code is **0 or 3** and stdout is non-empty → replace the command with
   the rewritten one (args folded into the string).
4. Any other exit code, any exception, or empty stdout → **return `undefined`** and
   let the original command run untouched.

**Setup.** `cp mods/rtk.ts ~/.commandcode/mods/`. Requires the `rtk` binary on
`PATH` (currently `/opt/homebrew/bin/rtk`).

**Note.** Fail-open is the design: a broken `rtk` degrades to normal commands
rather than blocking work. Exit code 3 means "rewrite, advisory" and still
mutates the command.

#### `usage.ts`

**Purpose.** Account for tokens per session, and estimate context-window pressure.

**Steps:**
1. `onSessionStart` → status `⚡ usage meter ready`.
2. On every `model_request_end`, read `usage` accepting both camelCase and
   snake_case keys (`inputTokens`/`input_tokens`/`promptTokens`/`prompt_tokens`,
   and equivalents for output, cache read, cache write). Accumulate totals, count
   requests, record the model.
3. Compute `ctxEstimate = input + cacheWrite + (claudeish ? cacheRead : 0)`, where
   `claudeish` matches `/claude|anthropic/i` against the model name.
4. Refresh the status line: `⚡ in 12k · out 3.4k · ctx ~180k [████░░░░░░ 45%]`.
5. `/tokens` opens the full report (input, cache read, cache write, output,
   sub-agents, context bar, last turn, model, timestamp). `/tokens reset` zeroes
   every counter.

**Setup.** `cp mods/usage.ts ~/.commandcode/mods/`

**Note.** The context percentage needs the context size, and there is **no
settings key for mod options** — they are launch-time CLI flags only:

```bash
cmd --mod-option contextWindow=200000
```

### 2.2 MCP servers (4) — all `WORKING`

Registered at **user** scope in `~/.commandcode/mcp.json` (`cmd mcp list` shows
`agentmemory` resolving at `local` scope, which wins).

| Server | Command | Purpose | Live status |
|---|---|---|---|
| `headroom` | `~/.local/bin/headroom mcp serve` | Compress/retrieve tool output | `WORKING` |
| `playwright` | `npx @playwright/mcp@latest` | Drive a real browser | `WORKING` |
| `agentmemory` | `npx -y @agentmemory/mcp` | Cross-session memory | `WORKING` — engine started, §8 |
| `satomoext` | `node ~/Documents/satomoext-app/dist/mcp/bridge.js` | Local-AI routing (Laya, Nomic), project index | `WORKING` |

**Setup — exact CLI.** All flags come **before** the server name; `--` separates the
name from the stdio command:

```bash
cmd mcp add --scope user playwright -- npx -y @playwright/mcp@latest
cmd mcp add --scope user headroom -- ~/.local/bin/headroom mcp serve
cmd mcp add --scope user satomoext -- node ~/Documents/satomoext-app/dist/mcp/bridge.js
```

Scopes resolve to files: `local` → `~/.commandcode/projects/<slug>/mcp.json`
(private, default) · `project` → `.mcp.json` in the repo (shared) · `user` →
`~/.commandcode/mcp.json`. Precedence is `local` > `project` > `user`.

Config key is `mcpServers`; each entry takes `transport` (`stdio`/`http`),
`command`, `args`, `env`, `enabled`.

### 2.3 Hooks — 1 `WORKING` (graphify search guard)

Command Code supports Claude-style lifecycle hooks. It accepts four events only:
`PreToolUse` (can block), `PostToolUse` (advisory), `Stop` (forces revision, max
3 retries), `SessionStart` (context injection). **Matchers are lowercase tool
ids**: `shell`, `read`, `write`, `edit` — *not* `Bash`/`Read`/`Glob`.

**The one hook, added 2026-11-25** — in `~/.commandcode/settings.json`, alongside
the existing `mods` and `skills` keys:

```json
"hooks": {
  "PreToolUse": [
    {
      "matcher": "shell",
      "hooks": [
        { "type": "command", "command": "/Users/giangvincent/.local/bin/graphify hook-guard search" }
      ]
    }
  ]
}
```

**Why only the search guard.** graphify's read guard reads `tool_input.file_path`,
but Command Code's `read_file` sends `absolute_path` — so it is a **silent
no-op** there. The search guard reads `tool_input.command`, which Command Code's
`shell_command` does send. See §5.2 for the full payload comparison.

Exit codes: `0` = parse stdout as JSON · `2` = block (PreToolUse) or retry
(Stop) · anything else = non-blocking error. Hooks are skipped entirely in plan
mode. `timeout` is in seconds, default 30, max 600.

**Still not wired:** a graphify **read** guard on Command Code would need a shim
that copies `absolute_path` into `file_path` before calling the guard.

### 2.4 Scheduled jobs — mechanism exists, nothing scheduled

`~/.commandcode/cron/` holds only `scheduler-lease.json` (the scheduler's lock).
`~/.commandcode/cron/jobs.json` — the durable job store — **does not exist**, so
**zero scheduled jobs** are defined on this machine.

The mechanism is in-session only: the `cron_create` / `cron_list` /
`cron_delete` / `schedule_wakeup` tools, plus the `/loop [interval] [task]`
slash command. There is **no `cmd cron` CLI subcommand**.

```jsonc
// a durable job, written by the agent to ~/.commandcode/cron/jobs.json
{ "id": "…", "cron": "M H DoM Mon DoW", "prompt": "…",
  "createdAt": 0, "recurring": true, "durable": true }
```

`durable: false` (the default) keeps a job in the session store, restorable with
`cmd --resume` / `--continue`. Durable jobs live in `jobs.json` independently.
Recurring jobs use deterministic jitter and **expire after seven days**. Cap: 50
jobs. Kill switches: `COMMANDCODE_DISABLE_CRON=1`,
`COMMANDCODE_DISABLE_DURABLE_CRON=1`.

The scheduler runs inside a live `cmd` process — it is not a daemon, so a
durable job only fires while some `cmd` session is running.

### 2.5 Subagents — `WORKING`

`~/.commandcode/agents/` holds three agent definitions used by the runtime:

| Agent | Purpose |
|---|---|
| `poteto-agent` | The `/poteto-mode` delegate. `background: true`, `reasoningEffort: high`, **no `model:` line** — the model comes from `~/.cursor/rules/pstack-models.mdc`. |
| `comment-sicko` | Report-only agent that hunts comments and suppressions for deletion. Never writes application code. |
| `generalPurpose` | Default fallback subagent (`tools: "*"`). |

---

## 3. Codex

Codex has the widest **hook** and **MCP** surface of any host here, and the only
one whose scheduled tasks cannot be managed locally at all.

### 3.1 Hooks — 2 `WORKING`

`~/.codex/hooks.json` now holds two hooks:

```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "Bash",
        "hooks": [ { "type": "command",
                     "command": "/Users/giangvincent/.local/bin/graphify hook-check" } ] },
      { "matcher": "Bash",
        "hooks": [ { "type": "command",
                     "command": "rtk hook codex" } ] }
    ]
  }
}
```

**`graphify hook-check`** (pre-existing) verifies the project's knowledge graph is
current before a shell command runs. This is the **Codex** variant of graphify's
guard and it is *not* interchangeable with the Claude Code one (§5.2).

**`rtk hook codex`** (added 2026-11-25) rewrites shell commands through rtk, so
Codex's output is condensed **by the hook** rather than by the model remembering
to prefix commands. Before this, rtk on Codex was **prose only** — `AGENTS.md`
asked the model to prefix, and nothing enforced it.

Installed with rtk's own installer, which **merges** — the existing graphify
entry was preserved and the rtk entry appended as a second matcher group:

```bash
rtk init -g --codex
```

It also writes `~/.codex/RTK.md` and adds an `@…/RTK.md` reference to
`AGENTS.md` (idempotent — it reported the reference as already present).

**Two things that bite:**
1. **Codex requires hook trust.** A non-managed hook must be reviewed and trusted
   before it runs: open `/hooks` in the CLI and approve the new definition.
   Codex records trust against the hook's hash, so any change re-arms the prompt.
   **The new rtk hook still needs this** — it will not fire until trusted.
2. **`rtk hook codex` needs two specific fields** in the stdin payload:
   `hook_event_name` and `permission_mode`. Codex's `PreToolUse` event does send
   both (confirmed against the Codex hooks documentation), so the hook fires
   correctly in practice — but a hand-rolled test with a partial payload silently
   produces no output.

### 3.2 Rules (1) — `WORKING`

`~/.codex/rules/default.rules`:

```
prefix_rule(pattern=["npm", "run", "e2e"], decision="allow")
prefix_rule(pattern=["npm", "run", "e2e:setup"], decision="allow")
```

Pre-approves the project's e2e commands so Codex does not stall on a prompt.
Format is the `.rules` DSL (not JSON/YAML), auto-discovered from `~/.codex/rules/`.

**Drift:** this repo archives it as `rules/codex-default.rules`; the live file is
named `default.rules`.

### 3.3 MCP servers (6) — all `WORKING`

`~/.codex/config.toml`, `[mcp_servers.*]` sections.

| Server | Status | Note |
|---|---|---|
| `headroom` | `WORKING` | `~/.local/bin/headroom mcp serve` |
| `playwright` | `WORKING` | `npx @playwright/mcp@latest` |
| `agentmemory` | `WORKING` | engine started — §8 |
| `pencil` | `WORKING` | `~/.pencil/mcp/visual_studio_code/out/mcp-server-darwin-arm64` |
| `satomoext` | `WORKING` | local-AI routing |
| `MCP_DOCKER` | `WORKING` | `docker mcp gateway run --profile ai_coding` |

**Three entries were removed on 2026-11-25** because nothing replaced them and
nothing could start them:

| Removed | Why |
|---|---|
| `laya-control` | venv path does not exist; the capability is in `satomoext` (§6.2) |
| `node_repl` | pointed into `/Applications/ChatGPT.app`, which is **not installed** — Codex tried to spawn it on every launch |
| `computer-use` | `enabled = false`, and the command was a relative path (`./Codex Computer Use.app/…`) that only resolved from the wrong directory |

The `computer-use` **plugin** entries and the `notify` hook that reference the same
app were left alone — those are plugin config, not MCP servers.

**Setup.** Codex reads MCP servers from `config.toml`, not JSON:

```toml
[mcp_servers.playwright]
command = "npx"
args = ["@playwright/mcp@latest"]
```

### 3.4 Scheduled tasks — `DORMANT`, and not manageable locally

Codex **does** have scheduled tasks. They are created and managed **only in the
ChatGPT desktop app or on the web** — the CLI has no `automations` subcommand, no
config key, and no feature flag. Codex's own documentation states this
explicitly.

`~/.codex/automations/` is a real runtime directory (it historically held
`security-scan-for-lmt/memory.md`) but today contains **only** `.run-jitter-salt`,
a UUID seed used to randomise scheduled-run timing. No definitions survive.

Project-scoped tasks use RFC 5545 recurrence rules
(`RRULE:FREQ=MONTHLY;BYMONTHDAY=1;BYHOUR=9;BYMINUTE=0`). A scheduled task's
project must still be on disk when it fires.

### 3.5 Instructions

`~/.codex/AGENTS.md` (6.7 KB) carries the RTK command-prefix rules, the
laya-control routing policy, the "read `docs/analytics/` first" rule, and the
background feature-delegation block. `~/.codex/RTK.md` is imported by it via
`@~/.codex/RTK.md`.

---

## 4. Gemini

### 4.1 Hooks (2) — `WORKING`

`~/.gemini/settings.json`:

```json
"hooks": {
  "BeforeTool": [
    { "matcher": "run_shell_command",
      "hooks": [ { "type": "command",
                   "command": "/Users/giangvincent/.gemini/hooks/rtk-hook-gemini.sh" } ] },
    { "matcher": "read_file|list_directory",
      "hooks": [ { "type": "command",
                   "command": "/Users/giangvincent/.local/bin/graphify hook-guard gemini" } ] }
  ]
}
```

- **`rtk-hook-gemini.sh`** is a two-line script: `exec rtk hook gemini`. Gemini's
  hook protocol differs from Claude Code's, so rtk ships a dedicated processor.
- **`graphify hook-guard gemini`** is the Gemini-specific guard. It takes **no
  stdin** and always returns `{"decision":"allow"}`, appending a graphify nudge as
  `additionalContext` only when a graph exists. It cannot block.

**Setup.** Put the script in `~/.gemini/hooks/` and register it in
`~/.gemini/settings.json` under the `hooks` key.

**Drift.** This repo archives the loose script `hooks/rtk-hook-gemini.sh` but
**not** the `settings.json` wiring, and **not** the graphify guard.

### 4.2 MCP servers (2)

| Server | Status | Note |
|---|---|---|
| `pencil` | `WORKING` | `~/.pencil/mcp/visual_studio_code/out/mcp-server-darwin-arm64` |
| `agentmemory` | `WORKING` | engine started — §8 |

`gemini.json` in this repo is the only archived MCP file that uses shell-style
env expansion (`${AGENTMEMORY_URL:-http://localhost:3111}`) and the only one that
sets `AGENTMEMORY_TOOLS`.

### 4.3 Instructions — `WORKING`, but not what the archive holds

`~/.gemini/GEMINI.md` is an **RTK** file, not a graphify file: it documents
`rtk gain`, `rtk discover`, `rtk proxy`, a name-collision warning against the
unrelated `rtk` (Rust Type Kit), and states that "all other commands are
automatically rewritten by the Claude Code hook."

This repo archives a different `instructions/GEMINI.md` — a 9-line **graphify**
section with no RTK content. So `rtk` overwrote Gemini's graphify instructions
after the extraction. Gemini still has its graphify *hook* (§4.1), so the graph
guard works; only the prose instructions changed.

The live file also cross-references `CLAUDE.md`, which reads oddly on Gemini but
matches the fact that `rtk init` writes one RTK file and reuses it across hosts.

---

## 5. Claude Code

### 5.1 Hooks (3) — `WORKING`

`~/.claude/settings.json`:

```json
{
  "permissions": { "allow": [] },
  "hooks": {
    "PreToolUse": [
      { "matcher": "Bash",
        "hooks": [ { "type": "command", "command": "rtk hook claude" } ] },
      { "matcher": "Bash|Grep",
        "hooks": [ { "type": "command",
                     "command": "/Users/giangvincent/.local/bin/graphify hook-guard search" } ] },
      { "matcher": "Read|Glob",
        "hooks": [ { "type": "command",
                     "command": "/Users/giangvincent/.local/bin/graphify hook-guard read" } ] }
    ]
  }
}
```

Claude Code has the most complete graphify wiring of any host — both the search
guard and the read guard, on separate matchers.

**Drift.** **None of these three hooks are archived in this repo.** The repo's
`hooks/` folder contains only `codex-hooks.json` and `rtk-hook-gemini.sh`.

### 5.2 The payload-schema problem (why hooks are not portable)

This is the single most important practical fact in this document.

graphify ships several guard variants because each host's hook payload names its
fields differently. Verified by feeding each variant a real payload:

| Guard | Reads | Claude Code | Gemini | Command Code |
|---|---|---|---|---|
| `hook-guard search` | `tool_input.command` | ✅ works | n/a | ✅ works |
| `hook-guard read` | `tool_input.file_path` | ✅ works | n/a | ❌ **silent no-op** |
| `hook-guard gemini` | *(no stdin)* | n/a | ✅ works | n/a |
| `hook-check` | Codex payload | Codex only | n/a | n/a |

**Command Code's `read_file` sends `absolute_path`, not `file_path`.** The read
guard looks for `file_path`, `pattern` and `path`; finds none of them; and exits
0 with no output. It is a silent no-op — no error, no nudge, no way to tell it
apart from "no graph present".

That is why the Command Code hook to add is the **search guard only**: it is the
one guard whose field matches Command Code's shell payload, which is
`tool_input.command`.

**Both guards also only fire when `graphify-out/graph.json` exists in the
current project.** With no graph, they print nothing — by design.

### 5.3 MCP servers (0)

Claude Code's MCP config is empty on this machine. Every capability it has comes
from hooks and `CLAUDE.md`.

### 5.4 Instructions — `WORKING`, but not what the archive holds

`~/.claude/CLAUDE.md` is a 3-line pointer file:

```
@RTK.md
# graphify
- **graphify** (`~/.claude/skills/graphify/SKILL.md`) - any input to knowledge graph. Trigger: `/graphify`
When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.
```

`~/.claude/RTK.md` is byte-identical to this repo's `instructions/RTK.md`.

This repo archives a different `instructions/CLAUDE.md` — the full 9-line graphify
section, with the `graphify query` / `path` / `explain` routing rules and the
`graphify update .` instruction. The live file replaced those details with a
pointer to the installed `graphify` skill, which carries the same guidance.

**Practical effect:** the live arrangement is better — the full graphify procedure
lives in one place (`~/.claude/skills/graphify/SKILL.md`) instead of being
duplicated into every instruction file.

---

## 6. pi

pi has **no hook system**. It has a TypeScript **extension** API instead —
`ExtensionAPI` from `@earendil-works/pi-coding-agent`.

### 6.1 Extensions (2)

`~/.pi/agent/extensions/`:

- **`rtk.ts`** — rewrites bash commands through `rtk rewrite`. 2 s timeout.
  Requires rtk ≥ 0.23. A thin delegating extension: all rewrite rules live in
  rtk's Rust registry, not in this file. Exit contract: `0` + stdout = rewrite,
  `1` = no equivalent, `3` + stdout = advisory rewrite.
- **`laya-control/index.ts`** — calls the local Laya service over HTTP.
  Default `http://127.0.0.1:8765`, overridable via `LAYA_CONTROL_URL`, which
  **must** be a loopback address (the extension throws otherwise). 180 s timeout.

Also present: `custom-fallback.ts` and `provider-fallback.json`.

**Setup.** Drop a `.ts` file into `~/.pi/agent/extensions/`.

### 6.2 MCP servers (1) — `WORKING`

`~/.pi/agent/mcp.json`:

| Server | Status | Note |
|---|---|---|
| `satomoext` | `WORKING` | local-AI routing |

The `laya-control` entry was **removed on 2026-11-25** — its venv path does not
exist, and `satomoext` already exposes every tool it did.

**The laya-control dead path.** Three path variants have been used for this
server across hosts and configs:

```
~/Documents/tools/laya-mcp-control/.venv/bin/laya-control-mcp        ← repo + Codex
~/Documents/personal/laya-mcp-control 2/.venv/bin/laya-control-mcp   ← pi, live
~/Documents/personal/laya-mcp-control 2/.venv/bin/laya-control       ← AGENTS.md
```

**None of them exists.** The whole `laya-mcp-control` checkout is gone.

**But nothing is actually lost.** The `satomoext` MCP bridge exposes every
capability the standalone `laya-control` server did:

| laya-control tool | Now provided by |
|---|---|
| `laya_decide` | `satomoext` |
| `nomic_embed` | `satomoext` |
| `local_ai_status` | `satomoext` |
| `project_add` / `project_index` / `project_status` | `satomoext` |
| `route_coding_task` | `satomoext` |
| `lms_project_*` | `satomoext` |

Restoring the venv would only produce a second server exposing the same tools
under the same names, which is worse than removing the dead entry.

**Setup.** `cmd mcp add`-style flags do not apply to pi — pi reads
`~/.pi/agent/mcp.json` directly:

```json
{ "mcpServers": { "satomoext": {
  "command": "node",
  "args": ["/Users/giangvincent/Documents/satomoext-app/dist/mcp/bridge.js"] } } }
```

### 6.3 Packages (14)

`~/.pi/agent/settings.json` lists: `pi-caveman`, `@dietrichgebert/ponytail`,
`pi-gstack`, `pi-subagents`, `graphify-pi`, `@ifi/pi-spec`,
`pi-karpathy-guidelines`, `pi-free`, `@earendil-works/pi-radius`,
`@sherif-fanous/pi-rtk`, `pi-mcp-adapter`, `@cad0p/pi-fallback-provider`,
`context-mode`.

---

## 7. Cursor

### 7.1 Automations — `NOT INSTALLED`, with the tooling to create them

`~/.cursor/automations/` **does not exist**. No Cursor Automation has ever been
created on this machine.

Cursor's automation layer is built from three pieces:

| Piece | What it is | Where |
|---|---|---|
| **Cursor Automations** | Scheduled background runs, created through the `/automate` skill | `~/.cursor/automations/` (absent) |
| **`/loop`** | Recurring or self-paced task in a session | in-session |
| **Hooks / rules** | `hooks.json` and `.cursor/rules/*.mdc` | `~/.cursor/` |

### 7.2 The 19 Cursor-only skills — the authoring toolkit

`~/.cursor/skills-cursor/` holds 19 skills that exist to *create* automations.
None has been run on this machine:

| Skill | Creates |
|---|---|
| `automate` | A Cursor Automation (scheduled run) |
| `loop` | A recurring or self-paced task |
| `create-hook` | Cursor hooks — `hooks.json`, hook scripts, event handlers |
| `create-rule` | Cursor rules — `.cursor/rules/*.mdc`, `RULE.md`, `AGENTS.md` guidance |
| `statusline` | A CLI status line (aligned with Claude Code's spec) |
| `shell` | Literal shell execution for `/shell` requests |
| `split-to-prs` | Split a pile of work into small reviewable PRs |
| `review-bugbot` | Review via the Bugbot subagent |
| `review-security` | Security review |
| `migrate-to-skills` | Convert `.cursor/rules/*.mdc` + `.cursor/commands/*.md` to Agent Skills |
| `create-skill` / `create-subagent` | Agent Skills and subagents |
| `review` / `canvas` / `sdk` / `onboard` / `babysit` / `update-cli-config` / `update-cursor-settings` | Supporting tooling |

**These are Cursor-only.** `automate` and `loop` depend on Cursor's automation
runtime; `create-hook` writes Cursor-shaped `hooks.json`; `create-rule` writes
`.cursor/rules/`. None has a Command Code equivalent — Command Code's equivalent
is a **mod**, which is strictly more powerful.

**Setup.** These skills load automatically in Cursor from `~/.cursor/skills-cursor/`.
To use one, invoke it in a Cursor session. There is no CLI installer.

### 7.3 Rules (1) — `WORKING`

`~/.cursor/rules/pstack-models.mdc` — byte-identical to this repo's
`rules/pstack-models.mdc`. It maps each pstack role to a Command Code model id:

| pstack role | Model |
|---|---|
| `feature`, `refactoring`, `bug-fix`, `perf-issue`, `hillclimb` | `z-ai/glm-5.3-flash` |
| `judgment and prose` | `minimax/minimax-m3.1-flash` |
| `arena runners`, `arena cross-judge pool`, `interrogate reviewers` | GLM + MiniMax + `deepseek/deepseek-v4.1-flash` |
| `swarm workers` | `xiaomi/mimo-v2.6-flash` |

**Do not run `/setup-pstack`.** It rewrites this file with Cursor-format slugs
(effort baked into the id, e.g. `claude-opus-5-5-xhigh-fast`), which Command Code
rejects. Edit it by hand. Reasoning effort lives on the agent file
(`reasoningEffort` in `~/.commandcode/agents/poteto-agent.md`), not in the slug.

### 7.4 Other Cursor state

`~/.cursor/skills/` holds 7 design skills. `~/.cursor/plugins/local/` is **empty**.
`~/.cursor/mcp.json` **does not exist** — Cursor has no MCP servers configured.

---

## 8. agentmemory — installed everywhere, now running

This is the most widespread automation on the machine and the most broken.

**What it is.** A persistent memory server. The `iii` engine (v0.22.1) holds the
data and serves REST on port **3111**; a viewer serves on **3113**. The MCP shim
(`npx -y @agentmemory/mcp`) is a thin client that forwards to the engine.

**The state (before 2026-11-25).** The engine was **down**. Port 3111 was not
listening, the recorded PIDs (`~/.agentmemory/iii.pid` = 72148, `worker.pid` =
54806) were stale, and nothing supervised it — no launchd agent, no container,
no process manager.

Meanwhile **8 MCP shim processes were already running** across Codex, Gemini and
Command Code. With no engine reachable, each fell back to a reduced 7-tool local
set — so the servers looked healthy in `cmd mcp list` while the full memory
capability was unavailable.

**The state (now).** The engine is **running**, supervised by a launchd agent
(§8 start instructions below). `agentmemory status` reports
`Connected — v0.9.33 at http://localhost:3111`, `Health: ✓ healthy`, and the MCP
shims now reach the real store.

**Start it:**

```bash
npx -y @agentmemory/agentmemory@latest     # Terminal 1 — runs the engine
curl -fsS http://localhost:3111/agentmemory/livez
```

Note: `/health` returns **401** once the engine is up (it requires the secret);
`/livez` is the unauthenticated liveness check and returns
`{"service":"agentmemory","status":"ok","viewerPort":3113,"viewerSkipped":false}`.

**How it actually starts.** The CLI does not run the engine in the foreground. It:

1. Installs a **pinned** `iii` engine to `~/.agentmemory/bin/` if the version does
   not match — leaving any `iii` already on `PATH` untouched. (This machine had
   `iii` v0.22.1 on disk; the CLI upgraded the private copy to its pinned
   **v0.25.1**.)
2. Generates a compose project under
   `~/Library/Application Support/agentmemory/compose/worker-compose.yaml`.
3. Spawns **`iii compose --namespace agentmemory-3111 --up --file …`** detached,
   writes `~/.agentmemory/engine-state.json`, and exits.

The detached daemon then runs three workers — `state`, `http` (port 3111), and
`agentmemory` — plus a `iii-compose-reaper`. Each worker has its own restart
policy (`on-failure`, 5 attempts, 60 s window).

**Start it and keep it running across reboots.** The launchd job runs the CLI
once at load; the CLI starts the detached daemon and exits.

```xml
<!-- ~/Library/LaunchAgents/com.agentmemory.engine.plist -->
<key>Label</key><string>com.agentmemory.engine</string>
<key>ProgramArguments</key>
<array>
  <string>/bin/sh</string><string>-lc</string>
  <string>exec /Users/giangvincent/.nvm/versions/node/v22.22.2/bin/npx -y @agentmemory/agentmemory@latest</string>
</array>
<key>EnvironmentVariables</key>
<dict>
  <key>HOME</key><string>/Users/giangvincent</string>
  <key>PATH</key><string>/Users/giangvincent/.nvm/versions/node/v22.22.2/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
</dict>
<key>RunAtLoad</key><true/>
<key>KeepAlive</key><false/>
</dict>
```

```bash
launchctl load ~/Library/LaunchAgents/com.agentmemory.engine.plist
```

**Why the CLI and not the engine directly.** The compose file points at the
agentmemory worker by an **npx cache path**
(`path://…/.npm/_npx/<hash>/node_modules/@agentmemory/agentmemory`), and the CLI
regenerates that file — with a new hash — on every start. A plist that pinned
`iii compose --file <path>` directly would break the next time the CLI ran.
Letting the CLI do the start keeps the two in sync.

**Pin the version** if you want the launchd job to be deterministic — edit
`@latest` to `@0.9.33` in the plist.

Other useful commands: `agentmemory status`, `agentmemory doctor`,
`agentmemory connect <agent>` (wires the MCP server into a detected agent),
`agentmemory stop`, `agentmemory remove`.

**The richer option.** The upstream `agentmemory` plugin registers **12 hooks and
17 skills** and auto-wires the MCP server via its `.mcp.json` — 54 MCP tools in
total, versus the 7-tool fallback you get today:

```bash
/plugin marketplace add rohitg00/agentmemory
/plugin install agentmemory
```

---

## 9. Drift table

The archive was taken **2026-11-17**. These are the differences as of
**2026-11-25**. Per [ADR-0001](./adr/0001-frozen-archive-with-drift-report.md),
the archive stays frozen and this table carries the truth.

| # | What | Archive says | Live is | Impact |
|---|---|---|---|---|
| 1 | `private-app` MCP | `~/Documents/private-app-app/dist/mcp/bridge.js` | `satomoext` → `~/Documents/satomoext-app/dist/mcp/bridge.js` | Archived path does not exist. The project was renamed. |
| 2 | `laya-control` MCP | venv under `~/Documents/tools/` (Codex) and `~/Documents/personal-temp/` (pi) | **Removed** from both hosts; capability moved to `satomoext` | ✅ fixed — no host carries the broken entry. |
| 3 | Claude Code hooks | **not archived** | 3 live hooks (rtk + 2 graphify guards) | The repo under-reports Claude Code's automation surface by 3 items. |
| 4 | Gemini hook wiring | **not archived** (only the loose script) | `settings.json` registers 2 hooks, incl. a graphify guard | The archive shows a script that appears unwired. |
| 5 | Codex hook path | `~/.local/bin/graphify` | `/Users/giangvincent/.local/bin/graphify` | Cosmetic; the `~` form does not expand in JSON. |
| 6 | Codex rules filename | `rules/codex-default.rules` | `~/.codex/rules/default.rules` | Cosmetic; Codex auto-discovers `*.rules`. |
| 7 | `node_repl` MCP | points into `/Applications/ChatGPT.app` | ChatGPT.app **not installed** | ✅ fixed — entry removed from `config.toml`. |
| 8 | `computer-use` MCP | `enabled: false` | still `enabled = false`, relative path | ✅ fixed — MCP entry removed (plugin entries kept). |
| 9 | agentmemory engine | assumed running | was down; 8 shims on a 7-tool fallback | ✅ fixed — engine started via launchd, `status` reports healthy. |
| 10 | `rules/pstack-models.mdc` | archived | live file **byte-identical** | ✅ no drift — verified, not assumed. |
| 11 | `mods/*.ts` (4) | archived | all 4 live, **byte-identical** | ✅ no drift — verified, not assumed. |
| 12 | `instructions/RTK.md` | archived | live `~/.claude/RTK.md` byte-identical | ✅ no drift. |
| 13 | `instructions/AGENTS.md` | archived | live `~/.codex/AGENTS.md` **differs** | Live imports RTK via an absolute path (`@/Users/…/RTK.md`); the archive uses `@~/.codex/RTK.md`. |
| 14 | `instructions/CLAUDE.md` | archived | live `~/.claude/CLAUDE.md` **differs** | Live is a short pointer file: `@RTK.md` plus a one-line `/graphify` trigger. The archive holds the full 9-line graphify section. |
| 15 | `instructions/GEMINI.md` | archived | live `~/.gemini/GEMINI.md` **differs** | Live is an **RTK** file, not a graphify file — rtk overwrote the graphify section. Live references "the Claude Code hook" and "CLAUDE.md". |

**Also true, outside the runtime layer:** the repo holds 44 skills that are not on
any Command Code skill path. 19 of them are the Cursor-only set in §7.2 (installed
at `~/.cursor/skills-cursor/`), and 5 more (`graphify`, `pdf`, `playwright`,
`develop-web-game`, `lms-project-analytics`) live in `~/.claude/`, `~/.codex/` and
`~/.gemini/`. The genuinely uninstalled remainder is the 6 `bmad-*` modules and
the 14 `merlin-*` skills.

---

## 10. Setup playbook

### 10.1 New machine, in order

```bash
# 1. Skills — the hub most agents read
git clone <this repo> && cp -r skills/* ~/.agents/skills/

# 2. MCP servers that are genuinely drop-in (npx fetches on demand)
cmd mcp add --scope user playwright -- npx -y @playwright/mcp@latest
cmd mcp add --scope user headroom -- ~/.local/bin/headroom mcp serve

# 3. Mods — drop in, no registration needed
mkdir -p ~/.commandcode/mods && cp mods/*.ts ~/.commandcode/mods/

# 4. Codex rules
mkdir -p ~/.codex/rules && cp rules/codex-default.rules ~/.codex/rules/default.rules

# 5. Codex hooks — graphify first, then rtk (rtk init MERGES, it does not clobber)
cp hooks/codex-hooks.json ~/.codex/hooks.json
rtk init -g --codex
# then: open Codex, run /hooks, trust the new hook

# 6. Claude Code hooks
#    merge the 3 PreToolUse entries into ~/.claude/settings.json

# 7. Gemini hooks
mkdir -p ~/.gemini/hooks && cp hooks/rtk-hook-gemini.sh ~/.gemini/hooks/
chmod +x ~/.gemini/hooks/rtk-hook-gemini.sh
#    then add the hooks block to ~/.gemini/settings.json

# 8. Machine-bound services — only if you actually used them
#    laya-control: use satomoext instead (§6.2)
#    pencil, computer-use, node_repl, MCP_DOCKER: rebuild from §3.3

# 9. Instruction files — edit out the 3 personal paths first
cp instructions/RTK.md ~/.claude/RTK.md
```

### 10.2 Per-host verification

```bash
cmd mods list                       # 4 mods, user scope
cmd mcp list                        # 4 servers
cmd skills list -d                  # why any skill was skipped
codex mcp list                      # MCP servers Codex sees
ls ~/.codex/automations/            # scheduled tasks (ChatGPT app only)
/hooks                              # in Codex: review + trust hooks
```

### 10.3 Repairs — applied 2026-11-25

All eight were applied on 2026-11-25. Backups of the four edited files are in
`~/.commandcode/backup-automations-2026-11-25/`.

| # | Action | File | Status | Reversible by |
|---|---|---|---|---|
| 1 | Delete `[mcp_servers.laya-control]` | `~/.codex/config.toml` | ✅ done | re-adding the block |
| 2 | Delete `[mcp_servers.node_repl]` (+ its `.env`) | `~/.codex/config.toml` | ✅ done | re-adding the block |
| 3 | Delete `[mcp_servers.computer-use]` | `~/.codex/config.toml` | ✅ done | re-adding the block |
| 4 | Delete `"laya-control"` | `~/.pi/agent/mcp.json` | ✅ done | re-adding the entry |
| 5 | Add the rtk hook to `PreToolUse` | `~/.codex/hooks.json` | ✅ done | removing the entry |
| 6 | Add the graphify search guard | `~/.commandcode/settings.json` | ✅ done | removing the `hooks` key |
| 7 | Install + load the launchd agent | `~/Library/LaunchAgents/com.agentmemory.engine.plist` | ✅ done | `launchctl unload` |
| 8 | Start the engine, verify health | — | ✅ done | `agentmemory stop` |

**One manual step remains:** trust the new Codex rtk hook — open Codex, run
`/hooks`, approve it. Until then the hook is registered but will not run.

**Side effect of repair 8:** the agentmemory CLI installs a **pinned** `iii`
engine to `~/.agentmemory/bin/`, upgrading the private copy from v0.22.1 to
**v0.25.1**. Any `iii` already on `PATH` is left untouched.
