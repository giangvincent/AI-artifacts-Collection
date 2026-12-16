# Feature map — five-repo-skills-2026-12-16

User-facing surface after the run: 9 skills become available in Hermes agent, and
8 fresh + 1 pre-existing in Command Code. This map records how each surfaces and
what it needs to actually run.

## Skill surface

| Skill | Invoked as | What the user gets | Needs to run |
|---|---|---|---|
| humanizer | `/humanizer` (model-invoked when editing prose) | Rewrites AI-sounding text to match the writer's voice; 26 pattern checks | Nothing — pure prompt skill |
| ego-browser | `/ego-browser` (model-invoked when a browser task appears) | Browser automation in the user's own logged-in browser via Spaces | ego lite app (free download, macOS/Windows); skill walks through install on first use |
| openaeo | `/openaeo` (model-invoked for AEO/visibility questions) | Full AEO audit: questions → engine answers → scoring → site checks → ranked fixes in `aeo/report.md` | python3 (stdlib only) |
| web-agent-testers | `/web-agent-testers` | Persona AI testers use a site like real people; every path compiles to a Playwright test | node + Playwright; `wat` CLI at archived plugin path (see hoist note in SKILL.md) |
| briefproof-build | `/briefproof-build` | Brief → quoted requirements → spec → tickets → blind acceptance check | Plugin mod (`state` tool) for ledger/pane — Claude Code plugin, not active in flat installs |
| briefproof-change | `/briefproof-change` | Change request on a finished briefproof run, same discipline | Finished run + plugin mod |
| briefproof-check | `/briefproof-check` | Blind-check an existing project against a brief | Clean clone + bash (works without mod; no ledger) |
| briefproof-adopt | `/briefproof-adopt` | Give an existing project the brief it never had | Plugin mod for ledger |
| briefproof-recheck | `/briefproof-recheck` | Re-verify stale requirements after file changes | Finished run + plugin mod |

## Per-agent state

- **Hermes** (`~/.hermes/skills/`): all 9 installed fresh, verified by check.py
  (frontmatter name == folder, description non-empty).
- **Command Code** (`~/.commandcode/skills/`): 8 installed fresh. `humanizer`
  already existed as a fuller variant (504-line SKILL.md + plugin packaging); it
  was kept, not downgraded. Its frontmatter still validates.
- **Archive** (this repo `skills/`): upstream copies of all 9, provenance rows in
  `extraction-log.tsv`.

## Known limitations (by design, recorded in constraints)

1. briefproof's five skills were written for its Claude Code plugin mod
   (`mcp__briefproof__state` ledger + capybara pane). Flat installs load them and
   they will run their prompt flow, but ledger-gated steps (pause/budget/resume)
   need the plugin. The mod is archived at `plugins/briefproof/` (Claude-Code-only,
   not ported).
2. web-agent-testers flat copy can't resolve `${CLAUDE_PLUGIN_ROOT}`; the hoist
   note inside SKILL.md points `wat` at the archived plugin CLI.
3. ego-browser without the ego lite app: skill loads, first browser task runs the
   documented app setup.

## Attestation

No new runtime automation (hooks/mods/MCP) was installed into either agent — the
surface change is skill discovery only. Structural proof: `proof.md` (43 item
checks, ok=43 bad=0; AC1-AC5 all pass).
