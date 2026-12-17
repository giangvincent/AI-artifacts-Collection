---
name: satomoext-scan
description: Propose a project analytics scan when artifacts are missing or the map is stale after real code changes; always ask the user first and never auto-run.
---

## Project analytics scan (satomoext)

Use this when a task needs the whole-picture map of a registered project:

- Check the project's scan artifacts and map with the `satomoext` MCP project and analytics tools; register the project first when it is not registered.
- Propose a scan only when artifacts are missing or the map predates real code changes. Say briefly why.
- Ask the user for approval before every scan. Stop if approval is withheld; never auto-run or silently retry.
- After approval, run the scan through the `satomoext` MCP analytics tools and report the result.
