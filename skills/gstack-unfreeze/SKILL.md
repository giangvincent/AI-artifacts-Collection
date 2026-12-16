---
name: gstack-unfreeze
description: |
  Clear the freeze boundary set by /skill:gstack-freeze, allowing edits to all directories
  again. (gstack)
license: MIT
metadata:
  upstream: https://github.com/garrytan/gstack
  source: unfreeze/SKILL.md
---
# Pi adapter note

This skill was generated from Garry Tan's [gstack](https://github.com/garrytan/gstack) for Pi.

- Use Pi's lowercase tools (`read`, `bash`, `edit`, `write`) when the upstream skill says Read, Bash, Edit, or Write.
- pi-gstack provides compatibility tools named `AskUserQuestion`, `Agent`, `Task`, `TodoWrite`, `ExitPlanMode`, and `gstack_safety` for upstream Claude Code workflows.
- For best `Agent` / `Task` behavior, install Pi's native subagent package with `pi install npm:pi-subagents`. If the `subagent` tool is available, prefer it for independent specialist agents; otherwise pi-gstack's built-in `Agent` / `Task` fallback is supported.
- gstack runtime path: `/Users/giangvincent/.pi/agent/gstack-pi/repo`. This adapter rewrites global `~/.claude/skills/gstack` and project `.claude/skills/gstack` references to that path and does not install anything into `~/.claude`.
- Browser, design, and PDF workflows need gstack's compiled binaries plus Bun/Playwright Chromium. If `/gstack-status` reports a missing or stale build, run `/gstack-build` once.

# Pi-native gstack unfreeze

This Pi adapter implements gstack safety behavior with extension hooks, not Claude Code hooks.

Immediately call the `gstack_safety` tool with:

```json
{ "action": "unfreeze" }
```

For `freeze` and `guard`, include a `directory` argument if the user supplied one. If no directory was supplied, call `gstack_safety` without `directory`; it will ask the user interactively in Pi.

Effects in Pi:

- `careful`: destructive bash commands ask for confirmation.
- `freeze`: `edit` and `write` are blocked outside the selected directory.
- `guard`: combines `careful` plus `freeze`.
- `unfreeze`: clears the edit boundary.
