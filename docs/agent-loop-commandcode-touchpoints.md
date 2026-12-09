# Command Code touchpoints for `/agent-loop` rename

This repo renamed the orchestrator skill from `verified-agent-loop` to `agent-loop`
(directory `skills/verified-agent-loop` → `skills/agent-loop`, invocation `/verified-agent-loop`
→ `/agent-loop`). The `/verify` skill is unchanged.

Command Code (and any other host) may still reference the old name/path in places outside this
repository. Update them as follows. This is a human checklist; nothing here is auto-applied.

## What changed (new canonical values)

- Skill name (frontmatter): `agent-loop`
- Invocation: `/agent-loop`
- Skill directory: `skills/agent-loop/` (was `skills/verified-agent-loop/`)
- Spec files (unchanged paths, updated content): `docs/specs/verified-agent-loop.md`, `docs/specs/automation-loop.md`
- Touchpoints doc: `docs/agent-loop-commandcode-touchpoints.md`

## Where to look (host-side / outside this repo)

1. **Saved prompts / slash-command definitions / agent configs**
   - Any host prompt or command that invokes `/verified-agent-loop` → change to `/agent-loop`.
   - Search common locations: `~/.commandcode`, `~/.agents`, `~/.claude`, `~/.codex`, `~/.config`, project `.commandcode`/`.claude` dirs, and any saved prompt libraries.
   - Suggested grep (run from `$HOME`): `grep -rl "verified-agent-loop" ~/.commandcode ~/.agents ~/.claude ~/.codex ~/.config 2>/dev/null`

2. **Host skill registry / installed skill copies**
   - If the host copies or symlinks skills from this repo, re-sync so `skills/agent-loop` is present and the stale `skills/verified-agent-loop` copy is removed.
   - Check host skill index/manifest files that list skill names or paths.

3. **Documentation / wikis / runbooks outside the repo**
   - Update any external docs, onboarding notes, or cheat sheets referencing `/verified-agent-loop` or `verified-agent-loop` skill.

4. **Automation / CI / scripts**
   - Any script, hook, or workflow that paths into `skills/verified-agent-loop/` → update to `skills/agent-loop/`.
   - Any automation that triggers `/verified-agent-loop` → `/agent-loop`.

5. **Memory / session history (optional, historical)**
   - Past session transcripts may still say `verified-agent-loop`; leave as historical unless a host search index keys off the old name.

## How to verify

- In this repo: `grep -R "verified-agent-loop" --exclude-dir=.git .` should only show intentional historical references (e.g. `.audit/`, `.scratch/`) and the spec filenames.
- In host dirs: run the grep above; expect zero hits after migration (or only historical transcripts).

## Intentional in-repo references left (historical)

- `.audit/automation-loop.tsv`, `.scratch/p8-resolution.md`, `.scratch/spec-verified-agent-loop.md` — historical notes; not updated.
- Spec filenames `docs/specs/verified-agent-loop.md` retained (content updated) to avoid breaking existing links.
