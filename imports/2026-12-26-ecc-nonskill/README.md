# ECC non-skill import (2026-12-26)

Source: `affaan-m/ecc` @ `88e768f5966094ce7ee163d205ce61c0a566ae31` (2026-12-23, v1.9.0 "Everything Claude Code").

Scope (per [ECC non-skill assets: adapt and install for Command Code + Hermes](https://github.com/giangvincent/AI-artifacts-Collection/issues/47)): curated, high-value subset per asset type; every omitted item recorded as skipped with reason in `manifest.tsv`. Non-skill assets only (skills already imported separately on 2026-12-26).

Decisions applied:
- Destination/scope: [Confirm destination and scope for ECC non-skill port](https://github.com/giangvincent/AI-artifacts-Collection/issues/49).
- Hermes form (agents/commands): [Choose Hermes-native form for ECC agents and commands](https://github.com/giangvincent/AI-artifacts-Collection/issues/48) — agents/commands converted to Hermes skills under `~/.hermes/skills/ecc-agents/` and `~/.hermes/skills/ecc-commands/`; Command Code keeps native `~/.commandcode/agents|commands/*.md`.
- Repo layout/record: [Decide repo record and layout for ECC non-skill assets](https://github.com/giangvincent/AI-artifacts-Collection/issues/50) — reuse existing category dirs; add `commands/`/`scripts/` only when a curated asset is actually ported; full record in this manifest; `extraction-log.tsv` only for artifacts actually copied into this repo.

Adaptation notes (provisional, pending [Define adaptation policy for models, tools, and Claude-only command prose](https://github.com/giangvincent/AI-artifacts-Collection/issues/52) / [Decide portability and install form for ECC rules, hooks, scripts, and MCP config](https://github.com/giangvincent/AI-artifacts-Collection/issues/51)):
- `model:` dropped (inherit session model) instead of mapping ECC `sonnet/opus/haiku` to a CC-gated id.
- ECC Claude tool names mapped to Command Code names (`Read/Grep/Glob/Bash/Write/Edit` -> `read_file/grep/glob/shell_command/write_file/edit_file`); unrecognized/MCP-only tool names dropped.
- Claude-only command prose (`Task tool`/subagent/`AskUserQuestion`/TodoWrite) not ported in this starter slice; such commands left for the adaptation-policy ticket.
- Hermes agent/command skills carry the adapted body with a short provenance header; no Claude-only tool assumptions.

## Counts (this starter slice)

| type | source total | ported (this slice) | skipped/deferred | notes |
|---|---:|---:|---:|---|
| agents | 72 | 6 | 66 | core 6 ported; rest deferred pending subset/adaptation decisions |
| commands | 99 | 4 | 95 | core 4 ported (no Claude-only Task/subagent prose); rest deferred |
| rules | 122 | 0 | 122 | deferred pending portability ticket #51 |
| hooks | 10 | 0 | 10 | deferred pending portability ticket #51 |
| mcp-configs | 1 | 0 | 1 | deferred pending portability ticket #51 |
| scripts | 78 | 0 | 78 | deferred pending portability ticket #51 |

## Targets

- Command Code (live): `~/.commandcode/agents/<name>.md`, `~/.commandcode/commands/<name>.md`
- Hermes (live): `~/.hermes/skills/ecc-agents/<name>/SKILL.md`, `~/.hermes/skills/ecc-commands/<name>/SKILL.md`
- Repo (this slice): `agents/`, `commands/` (adapted copies) + this manifest/README; `extraction-log.tsv` rows for copied artifacts.
