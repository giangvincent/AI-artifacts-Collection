# Skill install / re-sync mechanics for this repo

Research for [issue #39](https://github.com/giangvincent/AI-artifacts-Collection/issues/39) (child of wayfinder map #37, sibling of #41). Non-normative: documents how an updated skill in this repo reaches `~/.commandcode/skills/<name>/`. Evidence gathered 2026-12-08 on macOS (Command Code 1.93.6).

## 1. Question restated

How does an updated skill in the skills repo (`skills/<name>/`) reach the installed copy at `~/.commandcode/skills/<name>/`? Specifically:

1. Is the install a recursive directory copy? (Precedent: `skills/floorplan` ships `assets/` + executable `scripts/`; `~/.commandcode/skills/floorplan` contains all of them.)
2. Do *new* bundled subdirectories (e.g. `skills/agent-loop/monitor/`) travel on a re-install?
3. Is there a re-sync command (host CLI, mod, script, settings.json entry, manifests/*.json) or a manual re-copy?
4. What makes the installed copy go stale, and how does one re-sync today?

What a bundled-executable skill must do to stay current after edits is in §6.

## 2. Mechanism with evidence

There are **two distinct installed populations** on this machine, and they must not be conflated:

- **Linked (symlink) population** — 84 entries under `~/.commandcode/skills/` are symlinks into `~/.agents/skills/` (e.g. `~/.commandcode/skills/research -> ../../.agents/skills/research`). These come from the Agent-Skills hub (`~/.agents/skills/`, 104 real dirs) and are tracked by `~/.agents/.skill-lock.json` (version 3, 86 entries).
- **Copied (real-dir) population** — 27 entries under `~/.commandcode/skills/` are real directories (not symlinks): `agent-loop`, `floorplan`, `verify`, `frontend-design`, `handoff-writer`, `karpathy-guidelines`, `laravel-specialist`, `laya-*`, `minimalist-ui`, `nodejs-backend-patterns`, `openui`, `ponytail*`, `python-appservice-deploy`, `security-audit`, `stageshow`, `subagent-driven-development`, `ui-ux-pro-max`, `vercel-react-*`, `vue-best-practices`, `web-design-guidelines`.

`agent-loop`, `floorplan`, and `verify` (the three repo skills under test) are in the **copied** population and are **not** in `~/.agents/.skill-lock.json` (verified: `agent-loop`, `floorplan`, `verify` ∉ lock keys). They are also absent from the repo's own `manifests/skills-lock.json` and `manifests/agents-skill-lock.json`.

### 2.1 Is the install a recursive directory copy?

**Yes — for the Command Code native path.** The harness's `installSkill` (GitHub → `~/.commandcode/skills/`) does:

```js
// /Applications/Command Code.app/Contents/Resources/app/node_modules/@commandcode/harness/dist/index.js:52433
async function installSkill(params) { ... }
// ... line 52540:
await runtime.fs.cp({ from: skillTempDir, to: tempInstallDir });
```

and `runtime.fs.cp` is implemented (line 6767) with `recursive: true`:

```js
// dist/index.js:6767
cp: async ({ from, to, dereference, verbatimSymlinks }) => {
  await nodeCp(from, to, {
    recursive: true,
    force: true,
    dereference: dereference ?? false,
    verbatimSymlinks: verbatimSymlinks ?? false
  });
}
```

So the whole downloaded skill directory (SKILL.md + `assets/`, `scripts/`, `references/`, `agents/`, etc.) is copied recursively into a temp dir, then `rm`-ed into place on `--force`. Confirmed empirically: `~/.commandcode/skills/floorplan` contains every file present in `skills/floorplan` (SKILL.md, `agents/`, `assets/` incl. `ui/`, `vendor/fonts/`, `references/`, `scripts/lib/`, `workflow.json`) and `diff -r` reports the two trees **identical**. Same for `agent-loop` (1 file) and `verify` (1 file): `diff -r` reports **identical** between repo and installed copies.

**How the floorplan copy was made (best effort, partly unverified):** The repo's `extraction-log.tsv` records `skills/floorplan` as `copied` from `github (haydenschmitty/floorplan)` (floorplan v0.11.0). No lock entry exists for it in `~/.agents/.skill-lock.json` or the repo manifests, so it was **not** installed through the lock-based Agent-Skills tooling. It is a real directory under `~/.commandcode/skills/`, consistent with either (a) `cmd skills add haydenschmitty/floorplan --global` (Command Code native, recursive) or (b) a manual `cp -r`. **Unverified** which of (a)/(b) happened; no install timestamp metadata beyond file mtimes (installed floorplan SKILL.md mtime `Nov 25 06:20`, repo `Dec 8 10:34`).

### 2.2 Manifests: what they govern

- `manifests/skills-lock.json` (version 1) — 7 entries, all `source: "JuliusBrussee/caveman"`, `sourceType: "github"`, with `skillPath` and `computedHash`. Governs the caveman skill family only.
- `manifests/agents-skill-lock.json` (version 3) — many entries from `mattpocock/skills`, `addyosmani/agent-skills`, `vercel-labs/skills`, `github/spec-kit`, `typesafe-ai/skills`, `multica-ai/andrej-karpathy-skills`, `JuliusBrussee/caveman`, with `sourceUrl`, `skillPath`, `skillFolderHash`, `installedAt`/`updatedAt`, and sometimes `pluginName`. This is a snapshot of the `~/.agents/.skill-lock.json`-style lockfile for the **hub** population (`~/.agents/skills/`).
- `agent-loop`, `floorplan`, and `verify` are **not** in either manifest, nor in `~/.agents/.skill-lock.json`, consistent with them not being installed via the lock-based (GitHub-source) tooling. The repo manifests are **provenance snapshots only** (PORTABILITY.md §"manifests/ — provenance only"); they do not drive Command Code discovery and Command Code does not read them.

**Unverified:** which exact CLI writes `~/.agents/.skill-lock.json` (likely the `skills`/`npx skills` Agent-Skills installer rather than `cmd`, given the `~/.agents` paths and `pluginName` fields). Command Code's own `cmd skills add` is a separate path that copies into `~/.commandcode/skills/` directly.

### 2.3 Discovery / precedence (why edits "take effect" only where copied)

Per `reference/skills.md` (command-code-knowledge) and harness `dist/index.js:16919+`: Command Code scans `.commandcode/skills` (project) and `~/.commandcode/skills` (user) plus `.agents/skills` equivalents; `.commandcode/skills` wins on name conflicts. There is **no watch/re-sync**: it reads whatever bytes are on disk in the skill dir at invocation time (SKILL.md is read on activation). So an edit propagates *only* if it lands in the directory Command Code actually reads — the installed copy, not the repo.

## 3. Do new bundled subdirectories travel?

- **Command Code native `cmd skills add --force`: yes.** Because install is `rm(oldDir)` + recursive `cp(entire downloaded dir)` (§2.1), any new subdirectory added upstream (e.g. `monitor/`) is copied in full, and files removed upstream are dropped (the old dir is removed first). `--force` is required when the skill already exists; without it the command errors with "already exists … Use --force to overwrite" (dist/index.js:52525).
- **Manual copy: only if the copy is recursive and replaces the target.** A naive `cp skills/agent-loop/SKILL.md ~/.commandcode/skills/agent-loop/` (single file) will **not** carry a new `monitor/` subdir. Use `rm -rf ~/.commandcode/skills/<name> && cp -r <repo>/skills/<name> ~/.commandcode/skills/<name>` (or `rsync -a --delete`).
- **Lock-based hub installs (`~/.agents/skills`):** tracked by folder hash; a re-install from source would replace the folder. **Unverified** whether the hub installer deletes stale subdirs on update; the lock stores a single `skillFolderHash`, implying whole-folder replacement, but not confirmed here.
- **Symlinked commandcode entries:** they point at `~/.agents/skills/<name>`, so they follow whatever is in the hub dir; still requires the hub copy to be refreshed.

## 4. Re-sync procedure (today)

There is **no `cmd skills update` / sync command** — `cmd skills` offers only `add`, `remove`, `list` (verified: `cmd skills --help` lists exactly those three). Re-sync options:

A. **GitHub-sourced skill (has a lock/source):**
```bash
cmd skills add <owner/repo> --skill <name> --global --force
# or, to be safe about stale files:
cmd skills remove <name> --global --yes
cmd skills add <owner/repo> --skill <name> --global
```

B. **Skill authored in this repo (agent-loop, floorplan, verify, and the other copied real-dir skills):** no automated path exists. Re-sync is a manual recursive replace:
```bash
name=agent-loop
src="/Users/giangvincent/Documents/personal/AI Skills - Extensions - Plugins/skills/$name"
rm -rf "$HOME/.commandcode/skills/$name"
cp -r "$src" "$HOME/.commandcode/skills/$name"
# if also used via the hub:
# rm -rf "$HOME/.agents/skills/$name" && cp -r "$src" "$HOME/.agents/skills/$name"
```
For a skill that is symlinked from `~/.commandcode/skills` into `~/.agents/skills`, refresh the hub copy instead (the symlink follows it).

C. **After any re-sync**, verify with `cmd skills list` and `diff -r <repo>/skills/<name> ~/.commandcode/skills/<name>` (must be empty).

## 5. What makes the installed copy go stale

- The installed copy is a **point-in-time snapshot**; nothing watches the repo. Editing `skills/<name>/SKILL.md` (or adding `scripts/`, `assets/`) in the repo does **not** propagate to `~/.commandcode/skills/<name>/`.
- Command Code reads the installed bytes on disk at invocation, so it keeps using the stale copy until a manual/forced re-copy lands.
- For the **linked** population, staleness has an extra hop: repo → `~/.agents/skills/<name>` → symlink. Refreshing only the repo leaves both stale.
- `disabledSkills` in `settings.json` and the `/skills` picker operate on the installed copy; they do not re-sync content.
- **Unverified:** whether `cmd skills add --force` updates `~/.agents/.skill-lock.json` for Command Code-native installs; observed lock entries for `karpathy-guidelines`/`openui` (which are also real dirs in `~/.commandcode/skills/`) suggest the lock may be touched, but not confirmed.

## 6. Staleness rule a bundled-executable skill must respect

For a skill that ships executable code (`floorplan`'s `scripts/*.mjs`, `assets/*.mjs`, `monitor/`-style dirs, etc.):

1. **Treat the installed directory as the runtime root.** `${COMMANDCODE_SKILL_DIR}` (and `${CLAUDE_SKILL_DIR}`) resolves to the installed copy's path, so every script/asset the SKILL.md invokes must exist *there*, not only in the repo.
2. **Any edit to SKILL.md, scripts, assets, or references requires a full recursive replace** of `~/.commandcode/skills/<name>/` (and the hub copy if symlinked) before the change is live; partial/single-file copies risk a SKILL.md that references a script that does not exist in the installed copy.
3. **Use replace-not-merge** (`rm -rf` target then `cp -r`, or `rsync -a --delete`) so renamed/deleted files do not linger as stale orphans that a recursive `cp` without deletion would leave behind.
4. **For GitHub-sourced skills, prefer `--force`** (which removes the old dir first) rather than hand-copying, to keep the lock and content consistent.
5. **Verify after every change:** `diff -r <repo>/skills/<name> ~/.commandcode/skills/<name>` must be empty and `cmd skills list` must still list the skill; for executable skills, run the referenced script from the installed path (`$COMMANDCODE_SKILL_DIR/scripts/...`) to confirm it resolves.

## Sources

- Harness: `/Applications/Command Code.app/Contents/Resources/app/node_modules/@commandcode/harness/dist/index.js` — `installSkill` (line 52433), `runtime.fs.cp` recursive (line 6767), discovery paths (line 16919+), `installSkill2` mod API (line 97507).
- Command Code CLI: `cmd skills --help` (v1.93.6) — only `add`/`remove`/`list`.
- Product reference: `/Applications/Command Code.app/.../bundled/command-code-knowledge/reference/skills.md` (storage locations, `cmd skills add`, selection priority).
- Repo: `PORTABILITY.md` (§new-machine adoption recipe: `cp -r skills/* ~/.agents/skills/`; manifests = provenance only), `extraction-log.tsv` (floorplan provenance), `manifests/skills-lock.json`, `manifests/agents-skill-lock.json`.
- Empirical: `diff -r` repo↔installed for `agent-loop`, `floorplan`, `verify` (all identical); symlink/real-dir census of `~/.commandcode/skills/` and `~/.agents/skills/`; `~/.agents/.skill-lock.json` key membership.