# automation-monitor (v1)

Read-only web monitor for a single automation run envelope
(`docs/automation/runs/<slug>.md`). Renders R1–R7 per
`docs/automation/runs/README.md` and shows the raw Markdown body in a
collapsible section.

## Run

```bash
node tools/automation-monitor/server.js --envelope <path> [--port 4173]
```

Examples:

```bash
node tools/automation-monitor/server.js --envelope docs/automation/runs/auth-refactor-2026-03-14.md
node tools/automation-monitor/server.js --envelope /abs/path/to/run.md --port 4173
```

Then open http://localhost:4173. The page polls `/api/envelope` every 2s, so
edits to the envelope file appear automatically.

Or via npm:

```bash
cd tools/automation-monitor
npm install
npm start -- --envelope ../../docs/automation/runs/<slug>.md
```

## Flags

- `--envelope <path>` (required): path to the envelope Markdown file.
- `--port <n>` (default 4173): HTTP port.

## Read-only

The server never writes to the envelope or any pointed file. It only reads.

## Pointer resolution

Repo root is resolved by walking upward from the envelope file's directory until
a directory containing a `.git` entry is found; otherwise the envelope file's
parent directory is used. Repo-relative pointers (the default form) resolve
against that root. Absolute paths, URLs (`http://`, `https://`, `file://`),
and git SHA/commit ranges are handled per the convention.

## Dependencies

YAML parsing uses a vendored copy of `js-yaml` at `vendor/js-yaml.cjs.js`
(no install required to run). `package.json` also lists `js-yaml` for
convenience.

## Validation

Missing/invalid fields are reported in the UI (Errors/Warnings) without
crashing; the raw body is still shown when recoverable.
