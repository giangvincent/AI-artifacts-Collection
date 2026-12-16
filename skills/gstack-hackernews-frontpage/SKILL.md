---
name: gstack-hackernews-frontpage
description: |
  Scrape the Hacker News front page (titles, points, comment counts).
license: MIT
metadata:
  upstream: https://github.com/garrytan/gstack
  source: browser-skills/hackernews-frontpage/SKILL.md
---
# Pi adapter note

This skill was generated from Garry Tan's [gstack](https://github.com/garrytan/gstack) for Pi.

- Use Pi's lowercase tools (`read`, `bash`, `edit`, `write`) when the upstream skill says Read, Bash, Edit, or Write.
- pi-gstack provides compatibility tools named `AskUserQuestion`, `Agent`, `Task`, `TodoWrite`, `ExitPlanMode`, and `gstack_safety` for upstream Claude Code workflows.
- For best `Agent` / `Task` behavior, install Pi's native subagent package with `pi install npm:pi-subagents`. If the `subagent` tool is available, prefer it for independent specialist agents; otherwise pi-gstack's built-in `Agent` / `Task` fallback is supported.
- gstack runtime path: `/Users/giangvincent/.pi/agent/gstack-pi/repo`. This adapter rewrites global `~/.claude/skills/gstack` and project `.claude/skills/gstack` references to that path and does not install anything into `~/.claude`.
- Browser, design, and PDF workflows need gstack's compiled binaries plus Bun/Playwright Chromium. If `/gstack-status` reports a missing or stale build, run `/gstack-build` once.


# Hacker News front-page scraper

Scrapes the Hacker News (`news.ycombinator.com`) front page and returns the
top 30 stories as JSON. Each story has its rank, title, link URL, point count,
and comment count.

## Usage

```
$ $B skill run hackernews-frontpage
{
  "stories": [
    { "rank": 1, "title": "...", "url": "...", "points": 412, "comments": 87 },
    ...
  ],
  "count": 30
}
```

## How it works

1. Navigates to `https://news.ycombinator.com` via the daemon.
2. Reads the page HTML.
3. Parses each story row (HN's stable `tr.athing` structure) into a typed
   `Story` record.
4. Emits a single JSON document on stdout.

## Why this is the reference skill

`hackernews-frontpage` is the smallest interesting browser-skill: no auth,
stable HTML, deterministic output, file-fixture-friendly. Every Phase 1
component (SDK, scoped tokens, three-tier lookup, spawn lifecycle) is
exercised by `$B skill run hackernews-frontpage` and the bundled
`script.test.ts`.

When the HN HTML rotates and our selectors break, the test fails against the
captured fixture before users notice. That's the point.
