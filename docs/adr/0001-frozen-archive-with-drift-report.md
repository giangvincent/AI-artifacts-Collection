# Keep the archive frozen; put drift in a report

This repo is a point-in-time archive of what was extracted from the agent configs
on one machine on 2026-11-17. We keep it frozen and record the difference between
the archive and the live machine in a drift table inside
[`docs/AUTOMATIONS.md`](../AUTOMATIONS.md), rather than resyncing the archived
files to match the machine.

**Why:** the repo's value is provenance — `extraction-log.tsv` records which host
each artifact came from and what was deduplicated. Resyncing would silently rewrite
history and make "342 identical duplicates merged" untrue, while still failing to
stay current, because the machine keeps moving. A drift table keeps both facts
visible: the archive says what was true on 2026-11-17, and the report says what is
true now.

**Considered options:**

- *Resync the repo to live* — rejected. Rewrites provenance and still drifts.
- *Fix only the factually dead paths* — rejected as a half-measure: it leaves the
  archive's meaning ambiguous (is this 2026-11-17 or now?) without making the
  archive a mirror.
- *Leave drift undocumented* — rejected. Six real drifts exist today, three of them
  broken automations that fail silently.

**Consequences:** `mcp/*.json` in this repo still names `private-app` and the old
`laya-control` path. That is correct — they are a record, not a config to copy.
Anything to be installed today must come from the live machine or the setup steps
in `docs/AUTOMATIONS.md`.
