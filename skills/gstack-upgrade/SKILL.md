---
name: gstack-upgrade
description: |
  Update pi-gstack and the Pi-managed upstream gstack checkout. Use when asked to upgrade
  or update gstack in Pi.
license: MIT
metadata:
  upstream: https://github.com/garrytan/gstack
  source: gstack-upgrade/SKILL.md
---
# Pi adapter note

This skill was generated from Garry Tan's [gstack](https://github.com/garrytan/gstack) for Pi.

- Use Pi's lowercase tools (`read`, `bash`, `edit`, `write`) when the upstream skill says Read, Bash, Edit, or Write.
- pi-gstack provides compatibility tools named `AskUserQuestion`, `Agent`, `Task`, `TodoWrite`, `ExitPlanMode`, and `gstack_safety` for upstream Claude Code workflows.
- For best `Agent` / `Task` behavior, install Pi's native subagent package with `pi install npm:pi-subagents`. If the `subagent` tool is available, prefer it for independent specialist agents; otherwise pi-gstack's built-in `Agent` / `Task` fallback is supported.
- gstack runtime path: `/Users/giangvincent/.pi/agent/gstack-pi/repo`. This adapter rewrites global `~/.claude/skills/gstack` and project `.claude/skills/gstack` references to that path and does not install anything into `~/.claude`.
- Browser, design, and PDF workflows need gstack's compiled binaries plus Bun/Playwright Chromium. If `/gstack-status` reports a missing or stale build, run `/gstack-build` once.

# gstack upgrade in Pi

Upstream gstack's upgrade skill is designed for Claude Code's global gstack skills directory. This Pi package does not write to `~/.claude`.

Use the Pi-native upgrade flow instead:

1. Update the Pi package when a new adapter version exists:

   ```bash
   pi update npm:pi-gstack
   ```

2. Pull the latest upstream gstack checkout and regenerate Pi skills:

   ```text
   /gstack-sync
   ```

3. Rebuild browser/design/PDF binaries when `/gstack-status` says the build is missing or stale:

   ```text
   /gstack-build
   ```

4. Reload the Pi session if the UI still shows stale skills:

   ```text
   /reload
   ```
