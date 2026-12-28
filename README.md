# AI Skills · Extensions · Plugins — Collection

Portable artifacts gathered from every AI agent installed on this machine, extracted 2026-11-17.

- **1793** log entries · **341** identical duplicates merged into single copies · **22** older differing variants dropped (latest wins) · **1** replaced by a newer variant.
- Re-extracted 2026-12-16: **1192** skill folders on disk (including `youtube-lessons`, `autoharness-learn`, `unslop-text`); new artifacts from `.agents`, `.codex`, `.gemini`, `.hermes`, `.pi`, plus refreshed extension manifests, MCP configs (redacted) and hooks. Vendor/IDE extension trees (`.vscode`, `.antigravity*`, `.lmstudio`, `.paseo`, `.pyenv`) are scanned but their extension payloads are not copied.
- Imported 2026-12-26: **320** new skills from [affaan-m/ecc](https://github.com/affaan-m/ecc) (`88e768f`, v1.9.0) into `skills/` and the extraction log (9 name collisions kept as existing project versions). Total skill folders on disk: **1512**.
- One copy per artifact, deduped by name + content. Provenance for every copy is in [`extraction-log.tsv`](./extraction-log.tsv).
- **No secrets**: credentials, tokens, OAuth state, keys and `.env` files were excluded or redacted (`REDACTED`). See [Exclusions](#exclusions).
- **How to use this repo**: start with [`docs/USAGE.md`](./docs/USAGE.md) — repository map, installation commands for Command Code and other agents, how to choose skills, bundled plugin guides, and how to import new artifacts.

## Skills

> **Which skill for which job?** See [`docs/WORKFLOWS.md`](./docs/WORKFLOWS.md) — a map of all
> 280 installed skills onto everyday work flows (greenfield, brownfield, features, bugs, refactoring,
> review, perf), with a one-line cheat sheet.
>
> **Which automation runs, and how do I set it up?** See
> [`docs/AUTOMATIONS.md`](./docs/AUTOMATIONS.md) — every mod, hook, MCP server and
> scheduled job across six hosts, with its purpose, setup steps, live status, and the
> drift between this archive and the live machine.
>
> **Verified agent loop bundle.** Phase-gated "done" contract: orchestrator
> [`/agent-loop`](./skills/agent-loop/SKILL.md) + standalone Prove skill
> [`/verify`](./skills/verify/SKILL.md), implementing invariants P1–P5 (Verification-First,
> User-Centric Simulation, Adversarial Grading, Safety Gatekeeping, Deterministic Error
> Correction). Spec: [`docs/specs/verified-agent-loop.md`](./docs/specs/verified-agent-loop.md).
>
> **Automation loop bundle (verified agent loop automation).** Machine-readable
> envelope + phase runner over the verified-agent-loop bundle: refined phase loop
> (plan → build → test → merge → review → self-improvement → plan), merge phase
> gated by P4 (merge-ready only; never auto-merge, never push a merge), self-improvement producing revised-plan proposals.
> Spec: [`docs/specs/automation-loop.md`](./docs/specs/automation-loop.md). Orchestrator:
> [`/agent-loop`](./skills/agent-loop/SKILL.md); Prove:
> [`/verify`](./skills/verify/SKILL.md).



One folder per skill (folder with `SKILL.md`, or whitelisted docs for BMAD modules).

| Artifact | Source agent(s) | Kept from | Notes |
|---|---|---|---|
| `add-community-extension` | .agents (skills), .claude (skills), .continue (skills), .kiro (skills), .augment (skills), .codebuddy (skills), .factory (skills), .kilocode (skills), .trae (skills), .roo (skills), .qoder (skills) | — | same content, single copy kept |
| `agent-loop` | this repo | — | agent-loop orchestrator skill (`/agent-loop`); spec `docs/specs/verified-agent-loop.md`; invariants P1–P5 |
| `api-and-interface-design` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `architect` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `arena` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `ask-matt` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `autoharness-learn` | github (tigerless-labs/autoharness) | — | hoisted from plugin `skills/learn`; renamed to avoid colliding with existing `learn` skill; adapted for Command Code |
| `automate` | .cursor (skills-cursor) | — | same content, single copy kept |
| `automate-me` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `babysit` | .cursor (skills-cursor) | — | same content, single copy kept |
| `banner-design` | .agents (skills), .claude (skills), .gemini (skills), .continue (skills), .cursor (skills), .kiro (steering), .windsurf (skills), .opencode (skills), .augment (skills), .codebuddy (skills), .codewhale (skills), .factory (skills), .kilocode (skills), .trae (skills), .roo (skills), .qoder (skills) | — | same content, single copy kept |
| `benchmark-checklist` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `blast-radius` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `bmad-bmad-loop` | .bmad (cache/external-modules) | .bmad (cache/external-modules) | md/yaml/csv only; framework source excluded |
| `bmad-bmb` | .bmad (cache/external-modules) | .bmad (cache/external-modules) | md/yaml/csv only; framework source excluded |
| `bmad-cis` | .bmad (cache/external-modules) | .bmad (cache/external-modules) | md/yaml/csv only; framework source excluded |
| `bmad-gds` | .bmad (cache/external-modules) | .bmad (cache/external-modules) | md/yaml/csv only; framework source excluded |
| `bmad-tea` | .bmad (cache/external-modules) | .bmad (cache/external-modules) | md/yaml/csv only; framework source excluded |
| `bmad-wds` | .bmad (cache/external-modules) | .bmad (cache/external-modules) | md/yaml/csv only; framework source excluded |
| `brand` | .agents (skills), .claude (skills), .gemini (skills), .continue (skills), .cursor (skills), .kiro (steering), .windsurf (skills), .opencode (skills), .augment (skills), .codebuddy (skills), .codewhale (skills), .factory (skills), .kilocode (skills), .trae (skills), .roo (skills), .qoder (skills) | — | same content, single copy kept |
| `bro` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `browser-testing-with-devtools` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `canvas` | .cursor (skills-cursor) | — | same content, single copy kept |
| `cavecrew` | .agents (skills) | — | same content, single copy kept |
| `caveman` | .agents (skills) | — | same content, single copy kept |
| `caveman-commit` | .agents (skills) | — | same content, single copy kept |
| `caveman-compress` | .agents (skills) | — | same content, single copy kept |
| `caveman-help` | .agents (skills) | — | same content, single copy kept |
| `caveman-review` | .agents (skills) | — | same content, single copy kept |
| `caveman-stats` | .agents (skills) | — | same content, single copy kept |
| `chief-of-staff` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `ci-cd-and-automation` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `claude-handoff` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `code-review` | .agents (skills), .claude (skills), .commandcode (skills), .continue (skills), .kiro (skills), .augment (skills), .codebuddy (skills), .factory (skills), .kilocode (skills), .trae (skills), .roo (skills), .qoder (skills) | — | same content, single copy kept |
| `code-review-and-quality` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `code-simplification` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `codebase-design` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `context-engineering` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `correct` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `create-formal-verification-skill` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `create-hook` | .cursor (skills-cursor) | — | same content, single copy kept |
| `create-rule` | .cursor (skills-cursor) | — | same content, single copy kept |
| `create-skill` | .cursor (skills-cursor) | — | same content, single copy kept |
| `create-subagent` | .cursor (skills-cursor) | — | same content, single copy kept |
| `create-verification-skill` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `debugging-and-error-recovery` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `deprecation-and-migration` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `ctx-doctor` | npm (mksglu/context-mode) | — | context-mode 2.2.21; `ctx_doctor` skill |
| `ctx-stats` | npm (mksglu/context-mode) | — | context-mode 2.2.21; `ctx_stats` skill |
| `ctx-upgrade` | npm (mksglu/context-mode) | — | context-mode 2.2.21; `ctx_upgrade` skill |
| `design` | .agents (skills), .claude (skills), .gemini (skills), .continue (skills), .cursor (skills), .kiro (steering), .windsurf (skills), .opencode (skills), .augment (skills), .codebuddy (skills), .codewhale (skills), .factory (skills), .kilocode (skills), .trae (skills), .roo (skills), .qoder (skills) | — | same content, single copy kept |
| `design-system` | .agents (skills), .claude (skills), .gemini (skills), .continue (skills), .cursor (skills), .kiro (steering), .windsurf (skills), .opencode (skills), .augment (skills), .codebuddy (skills), .codewhale (skills), .factory (skills), .kilocode (skills), .trae (skills), .roo (skills), .qoder (skills) | — | same content, single copy kept |
| `develop-web-game` | .codex (skills) | — | same content, single copy kept |
| `diagnosing-bugs` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `documentation-and-adrs` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `domain-modeling` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `doubt-driven-development` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `figure-it-out` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `find-skills` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `floorplan` | github (haydenschmitty/floorplan) | — | floorplan v0.11.0; Node 18+, zero deps |
| `frontend-design` | .commandcode (skills) | — | same content, single copy kept |
| `frontend-ui-engineering` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `git-guardrails-claude-code` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `git-workflow-and-versioning` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `graphify` | .claude (skills), .codex (skills), .gemini (skills) | — | same content, single copy kept; 1 differing older variant(s) dropped: .codex (skills) |
| `grill-me` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `grill-with-docs` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `grilling` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `handoff` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `handoff-writer` | .commandcode (skills) | — | same content, single copy kept |
| `how` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `idea-refine` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `implement` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `implement-spec` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `improve-codebase-architecture` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `in-your-own-words` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `incremental-implementation` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `interrogate` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `interview-me` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `karpathy-guidelines` | .agents (skills), .claude (skills), .codex (skills), .commandcode (skills), .continue (skills), .kiro (skills) | — | same content, single copy kept; 1 differing older variant(s) dropped: .codex (skills) |
| `ketchup` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `ketchup-video` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `laravel-specialist` | .commandcode (skills) | — | same content, single copy kept |
| `laya-background-launch` | .commandcode (skills) | — | same content, single copy kept |
| `laya-model-recommend` | .commandcode (skills) | — | same content, single copy kept |
| `lms-project-analytics` | .codex (skills) | — | same content, single copy kept |
| `loop` | .cursor (skills-cursor) | — | same content, single copy kept |
| `loop-me` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `maintain-formal-verification-skill` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `maintain-verification-skill` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `make-bot-ui` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `merlin-archive` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-code-review` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-debugging` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-email` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-excalidraw` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-infographic` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-ocr-and-documents` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-pdf` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-plan` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-pptx` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-spreadsheet` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-tdd` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-web-designs` | .merlin (default-skills) | — | same content, single copy kept |
| `merlin-x-link-reader` | .merlin (default-skills) | — | same content, single copy kept |
| `migrate-to-shoehorn` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `migrate-to-skills` | .cursor (skills-cursor) | — | same content, single copy kept |
| `minimalist-ui` | .commandcode (skills) | — | same content, single copy kept |
| `no-comments` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `nodejs-backend-patterns` | .commandcode (skills) | — | same content, single copy kept |
| `onboard` | .cursor (skills-cursor) | — | same content, single copy kept |
| `openui` | npx skills (thesysdev/skills) | — | OpenUI generative UI; `npx skills add thesysdev/skills --agent command-code --skill openui` |
| `paseo` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `paseo-advisor` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `paseo-committee` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `paseo-handoff` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `paseo-help` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `paseo-plugin` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `pdf` | .codex (skills) | — | same content, single copy kept |
| `performance-optimization` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `planning-and-task-breakdown` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `playwright` | .codex (skills) | — | same content, single copy kept |
| `ponytail` | .commandcode (skills) | — | same content, single copy kept |
| `ponytail-audit` | .commandcode (skills) | — | same content, single copy kept |
| `ponytail-debt` | .commandcode (skills) | — | same content, single copy kept |
| `ponytail-gain` | .commandcode (skills) | — | same content, single copy kept |
| `ponytail-help` | .commandcode (skills) | — | same content, single copy kept |
| `ponytail-review` | .commandcode (skills) | — | same content, single copy kept |
| `poteto-help` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `poteto-mode` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `pr` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `principle-attack-the-premise` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-boundary-discipline` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-build-the-lever` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-encode-lessons-in-structure` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-exhaust-the-design-space` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-experience-first` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-explain-the-number` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-fix-root-causes` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-foundational-thinking` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-guard-the-context-window` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-laziness-protocol` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-make-operations-idempotent` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-migrate-callers-then-delete-legacy-apis` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-minimize-reader-load` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-model-the-domain` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-never-block-on-the-human` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-outcome-oriented-execution` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-prove-it-works` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-redesign-from-first-principles` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-separate-before-serializing-shared-state` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-sequence-verifiable-units` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-subtract-before-you-add` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-test-behavior-not-implementation` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `principle-type-system-discipline` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `prototype` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `pstack-tdd` | .cursor (plugins/pstack) | — | pstack v0.15.48; renamed from pstack's `tdd` (collides with the existing `tdd`) |
| `pstack-teach` | .cursor (plugins/pstack) | — | pstack v0.15.48; renamed from pstack's `teach` (collides with the existing `teach`) |
| `python-appservice-deploy` | .commandcode (skills) | — | same content, single copy kept |
| `recall` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `reflect` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `reframe` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `reproduce-and-fix-issues` | .cursor (plugins/pstack/automations) | — | pstack v0.15.48 |
| `research` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `resolving-merge-conflicts` | .agents (skills) | — | same content, single copy kept |
| `retro` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `review` | .cursor (skills-cursor) | — | same content, single copy kept |
| `review-bugbot` | .cursor (skills-cursor) | — | same content, single copy kept |
| `review-security` | .cursor (skills-cursor) | — | same content, single copy kept |
| `scaffold-exercises` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `sdk` | .cursor (skills-cursor) | — | same content, single copy kept |
| `security-and-hardening` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `security-audit` | .commandcode (skills) | — | same content, single copy kept |
| `setup-benny` | .cursor (plugins/pstack/automations) | — | pstack v0.15.48 |
| `setup-matt-pocock-skills` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `setup-pre-commit` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `setup-pstack` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `setup-ts-deep-modules` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `sharpen` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `shell` | .cursor (skills-cursor) | — | same content, single copy kept |
| `show-me-your-work` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `slides` | .agents (skills), .claude (skills), .gemini (skills), .continue (skills), .cursor (skills), .kiro (steering), .windsurf (skills), .opencode (skills), .augment (skills), .codebuddy (skills), .codewhale (skills), .factory (skills), .kilocode (skills), .trae (skills), .roo (skills), .qoder (skills) | — | same content, single copy kept |
| `source-driven-development` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `spec-driven-development` | .agents (skills), .claude (skills), .gemini (skills) | — | same content, single copy kept |
| `split-to-prs` | .cursor (skills-cursor) | — | same content, single copy kept |
| `statechart` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `statusline` | .cursor (skills-cursor) | — | same content, single copy kept |
| `subagent-driven-development` | .commandcode (skills) | — | same content, single copy kept |
| `swarm` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `tdd` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `teach` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `teach-arch` | .agents (skills) | — | same content, single copy kept |
| `teach-site` | .agents (skills) | — | same content, single copy kept |
| `technical-writing` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `test-driven-development` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `to-questionnaire` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `to-spec` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `to-tickets` | .agents (skills), .claude (skills), .commandcode (skills) | — | same content, single copy kept |
| `triage` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `triage-issue-reports` | .cursor (plugins/pstack/automations) | — | pstack v0.15.48 |
| `typesafe-ai` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `typescript-best-practices` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `ui-styling` | .agents (skills), .claude (skills), .gemini (skills), .continue (skills), .cursor (skills), .kiro (steering), .windsurf (skills), .opencode (skills), .augment (skills), .codebuddy (skills), .codewhale (skills), .factory (skills), .kilocode (skills), .trae (skills), .roo (skills), .qoder (skills) | — | same content, single copy kept |
| `ui-ux-pro-max` | .claude (skills), .commandcode (skills), .gemini (skills), .continue (skills), .cursor (skills), .kiro (steering), .windsurf (skills), .opencode (skills), .augment (skills), .codebuddy (skills), .codewhale (skills), .factory (skills), .kilocode (skills), .trae (skills), .roo (skills), .qoder (skills) | — | existing copy newer; this variant not kept; 15 differing older variant(s) dropped: .claude (skills), .gemini (skills), .continue (skills), .cursor (skills), .kiro (steering), .windsurf (skills), .opencode (skills), .augment (skills), .codebuddy (skills), .codewhale (skills), .factory (skills), .kilocode (skills), .trae (skills), .roo (skills), .qoder (skills) |
| `unslop` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `unslop-text` | .agents (skills) | — | imported from `~/.agents/skills/unslop-text` (dereferenced from `100x-engineer-skill`) |
| `update-cli-config` | .cursor (skills-cursor) | — | same content, single copy kept |
| `update-cursor-settings` | .cursor (skills-cursor) | — | same content, single copy kept |
| `using-agent-skills` | .agents (skills), .claude (skills) | — | same content, single copy kept |
| `vercel-react-best-practices` | .commandcode (skills) | — | same content, single copy kept |
| `vercel-react-native-skills` | .commandcode (skills) | — | same content, single copy kept |
| `verify` | this repo | — | agent-loop bundle standalone Prove-phase skill (`/verify`); spec `docs/specs/verified-agent-loop.md` |
| `vue-best-practices` | .commandcode (skills) | — | same content, single copy kept |
| `wait-what` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `wayfinder` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `web-design-guidelines` | .commandcode (skills) | — | same content, single copy kept |
| `why` | .cursor (plugins/pstack) | — | pstack v0.15.48 |
| `wizard` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `writing-beats` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `writing-for-agents` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `writing-fragments` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `writing-shape` | .agents (skills), .commandcode (skills) | — | same content, single copy kept |
| `youtube-lessons` | .commandcode (skills) | — | same content, single copy kept |


## Plugins

| Artifact | Source agent(s) | Kept from | Notes |
|---|---|---|---|
| `pstack` | .cursor (plugins) | .cursor (plugins) | v0.15.48, MIT — 62 skills hoisted to `skills/`, rest kept under `plugins/pstack/` |
| `context-mode` | npm / github (mksglu/context-mode) | npm | 2.2.21, ELv2; manifests (.claude/.codex/.zcode), hooks, per-agent dirs kept; 3 skills hoisted to `skills/`; MCP server registered in Command Code + Hermes |
| `ponytail` | .gemini (plugins) | .gemini (plugins) | plugin manifests kept |
| `caveman` | .gemini (plugins) | .gemini (plugins) | plugin manifests kept |
| `blender` | .hermes (plugins) | .hermes (plugins) | Hermes plugin, MCP config under `mcp/hermes-blender.json` |
| `autoharness` | github (tigerless-labs/autoharness) | github | v0.6.0, MIT — ported to Command Code Agent Plugins 1.0.0 (`plugin.json`, `mcp.json`, hooks, agents, adapted Python runtime); skill hoisted to `skills/autoharness-learn/` |

### autoharness

Self-learning skill-layer plugin by Tigerless Labs (MIT, zero third-party Python 3.11+ dependencies):
watches real sessions via hooks, distills reusable lessons into plain Agent Skills, consolidates
near-duplicates via a curator pass, tracks adherence in use, and archives unused agent-authored
skills without touching hand-written or installed skills.

Layout follows this repo's flat convention:

- `skills/autoharness-learn/` — the distilled-lessons skill (renamed from `learn` to avoid
  colliding with the existing `skills/learn/` from gstack).
- `plugins/autoharness/` — the plugin's own files: Agent Plugins 1.0.0 `plugin.json` & `mcp.json`
  (`stage-skill` stdio MCP server), `.claude-plugin/` upstream manifests, `hooks/` (`hooks.json`
  + `hooks.commandcode.json`), `agents/` (`reflector`/`curator` + Command Code `autoharness-*`
  variants), `src/autoharness/` (stdlib-only Python runtime adapted for Command Code), `tests/`,
  `docs/`, `tools/`, `LICENSE`.

Install into Command Code:

```bash
cmd plugins add ./plugins/autoharness
```

Then merge `hooks/hooks.commandcode.json` into `~/.commandcode/settings.json` and copy
`agents/autoharness-{reflector,curator}.md` into `~/.commandcode/agents/`. Note: Command Code's
hook engine supports `SessionStart`, `PreToolUse`, `PostToolUse`, and `Stop` (no `SessionEnd`), so
background reflection triggers mid-session on `Stop` (every `AUTOHARNESS_REFLECT_EVERY_N` tool calls,
default 50) and `/autoharness-learn` or `/skill:learn` distills on demand.

### floorplan

An interactive map of a codebase by Hayden Smith (MIT): every part, file and HTTP route gets a
plain-English name and description, plus a health check for exposed keys and open endpoints, the
app's screens, guided flows, and a card for whatever your AI just changed.

Layout follows this repo's flat convention:

- `skills/floorplan/` — the skill, with its `scripts/` (plain Node, zero dependencies), `references/`
  and `assets/`.
- `plugins/floorplan/` — the plugin's own files: `.claude-plugin/`, `.codex-plugin/`, `.agents/`,
  `docs/` (the manual), `tools/` (the checksum tool), `LICENSE`, `CHANGELOG.md`, `CHECKSUMS.txt`.

Install into Command Code:

```bash
cmd skills add haydenschmitty/floorplan --skill floorplan --global
```

It runs as-is. The skill body calls its scripts through `${CLAUDE_SKILL_DIR}`, which Command Code
resolves to the same path, and the format is plain Agent Skills. Needs Node 18+. No hooks, no MCP
servers, no dependencies, nothing fetched at runtime, and it only ever writes its own `floorplan/`
folder in the project you point it at.

One caveat: the map's Ask bar answers questions by spawning a host CLI, and floorplan only knows
the Claude Code CLI and Codex. Where the Claude Code CLI is absent, the map falls through to Codex
if that is installed. Build with `--agent codex` to make the map name Codex consistently.

### pstack

A 62-skill agent stack by Lauren Tan (MIT): `poteto-mode` (the workflow runner), 27 one-rule
`principle-*` skills, and the supporting cast — `arena`, `swarm`, `architect`, `interrogate`,
`statechart`, `ketchup`, `recall`, `reflect`, `unslop`. Ships 2 Cursor agents (`comment-sicko`,
`poteto-agent`) and a `benny` automation pack (3 more skills).

Layout follows this repo's flat convention:

- `skills/` — all 62 skills, one folder each. `tdd` and `teach` ship renamed as `pstack-tdd` and
  `pstack-teach` because this repo already had skills by those names.
- `plugins/pstack/` — the plugin's own files: `plugin.json`, `.cursor-plugin/plugin.json`,
  `README.md`, `LICENSE`, `assets/`, `docs/` (the 10-page guide), `agents/`, `automations/benny/`.
- The `benny` skills are hoisted into `skills/` as well; their `FOR_AGENTS.md` and `templates/`
  links were re-pointed at `plugins/pstack/automations/benny/`, which holds the rest of the pack.

Install the stack into Command Code with one settings entry, which keeps the `docs/` links working:

```json
{ "skills": ["~/.commandcode/pstack/skills", "~/.commandcode/pstack/automations/benny/skills"] }
```

⚠️ pstack is authored for Cursor. The skills are plain Agent Skills and load in any agent, but the
workflow skills spawn Cursor subagents with per-role models, and `/loop`, Custom Modes and
`/deslop` (from the sibling `cursor-team-kit` plugin) are Cursor features with no equivalent here.

## Agents

Command Code custom subagents (Markdown, loaded from `~/.commandcode/agents/`).

| Artifact | Source agent(s) | Kept from | Notes |
|---|---|---|---|
| `generalPurpose.md` | this repo | — | shim for pstack's Cursor-style `generalPurpose` name; Command Code ships it as `general` |
| `poteto-agent.md` | .cursor (plugins/pstack) | .cursor (plugins/pstack) | pstack delegate agent, ported to Command Code model + effort + path |

## Mods

Command Code mods (TypeScript).

| Artifact | Source agent(s) | Kept from | Notes |
|---|---|---|---|
| `account-usage.ts` | .commandcode | .commandcode |  |
| `ponytail.ts` | .commandcode | .commandcode |  |
| `rtk.ts` | .commandcode | .commandcode |  |
| `usage.ts` | .commandcode | .commandcode |  |

## Extensions

Installed-extension manifests (marketplace ID lists), not the extension payloads.

| Artifact | Source agent(s) | Kept from | Notes |
|---|---|---|---|
| `antigravity-extensions.json` | .antigravity | .antigravity | installed-extension manifest |
| `antigravity-ide-extensions.json` | .antigravity-ide | .antigravity-ide | installed-extension manifest |
| `cursor-extensions.json` | .cursor | .cursor | installed-extension manifest |
| `windsurf-extensions.json` | .windsurf | .windsurf | installed-extension manifest |

## MCP Servers

`mcpServers` sections extracted from each agent's config, secrets `REDACTED`.

| File | Source | Contents |
|---|---|---|
| `codex.json` | `.codex/config.toml` | 9 servers: MCP_DOCKER, agentmemory, computer-use, headroom, laya-control, node_repl, pencil, playwright, private-app |
| `commandcode.json` | `.commandcode/mcp.json` | 4 servers: headroom, playwright, agentmemory, private-app |
| `commandcode-project.json` | `.commandcode/projects/users-<username>/mcp.json` | 1 server: agentmemory |
| `pi.json` | `.pi/agent/mcp.json` | 2 servers: laya-control, private-app |
| `gemini.json` | `.gemini/settings.json` | 2 servers: pencil, agentmemory |
| `headroom-installs.json` | `.headroom/mcp_installs.json` | install manifest (fingerprint only, no secrets) |
| `continue-config.yaml` | `.continue/config.yaml` | model/provider config, `apiKey` redacted |

## Rules

| Artifact | Source agent(s) | Kept from | Notes |
|---|---|---|---|
| `codex-default.rules` | .codex/rules | .codex/rules |  |
| `pstack-models.mdc` | this repo | — | pstack per-role models for Command Code (GOAT models) |

## Hooks

| Artifact | Source agent(s) | Kept from | Notes |
|---|---|---|---|
| `codex-hooks.json` | .codex | .codex |  |
| `rtk-hook-gemini.sh` | .gemini/hooks | .gemini/hooks |  |

## Instructions

Global memory files (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `RTK.md`) — deduped, latest wins.

| Artifact | Source agent(s) | Kept from | Notes |
|---|---|---|---|
| `AGENTS.md` | . (file), .codex (file), .commandcode (file), .pi (file) | . (file) | 2 differing older variant(s) dropped: .commandcode (file), .pi (file) |
| `CLAUDE.md` | . (file), .claude (file) | . (file) | 1 differing older variant(s) dropped: .claude (file) |
| `GEMINI.md` | . (file), .gemini (file) | . (file) | 1 differing older variant(s) dropped: .gemini (file) |
| `RTK.md` | .claude (file), .codex (file) | .claude (file) | 1 differing older variant(s) dropped: .codex (file) |

## Manifests

Lockfiles and agent store metadata.

| Artifact | Source agent(s) | Kept from | Notes |
|---|---|---|---|
| `agents-skill-lock.json` | ~/.agents | ~/.agents |  |
| `micro-agent` | ~ | ~ |  |
| `skills-lock.json` | ~ | ~ |  |

## Agents scanned

| Agent | Portable artifacts |
|---|---|
| `.agents` | 87 shared skills (the cross-agent skills hub, incl. `unslop-text`), skill lockfile |
| `.commandcode — Command Code` | 23 skills, 4 mods, MCP (6 user + 1 plugin server), AGENTS.md, `pstack` + `floorplan` + `autoharness` plugins |
| `.codex — Codex` | 6 skills, 6 plugin groups (19 plugins), rules, hooks, 1 automation, MCP (9 servers), AGENTS.md |
| `.claude — Claude Code` | 14 skills, CLAUDE.md, RTK.md (MCP config empty) |
| `.gemini — Gemini CLI` | 9 skills, hooks, MCP (2 servers), GEMINI.md |
| `.pi — Pi agent` | MCP (2 servers), AGENTS.md |
| `.cursor — Cursor` | 7 + 19 skills, extensions manifest, `pstack` plugin (62 skills) |
| `.continue — Continue.dev` | 10 skills, provider config (redacted) |
| `.kiro — AWS Kiro` | 3 skills + 7 steering skills, MCP (empty) |
| `.merlin — Merlin` | 14 default skills |
| `.bmad — BMAD Method` | 6 external modules (docs/workflows whitelisted) |
| `.windsurf / .opencode / .augment / .codebuddy / .codewhale / .factory / .kilocode / .trae / .roo / .qoder` | 7-skill design pack each |
| `.antigravity / .antigravity-ide` | extensions manifests only |
| `home root` | AGENTS.md, CLAUDE.md, GEMINI.md, skills-lock.json, .micro-agent |

## Exclusions

**Not portable (runtime/state) — seen but not copied:**

- `.claude.json` + backups (auth-adjacent session state)
- `.codex/.tmp` plugin MCP cache copies
- Command Code: `plans/`, `taste/`, `cron/`, `sessions/`, `cache/`, `memories/`
- `.paseo/agents/` per-project runtime workspaces
- `.headroom/ccr_store.db`, `.agentmemory/` engine state, `.cursor/ai-tracking/`
- `.agent-browser/` Chrome-for-Testing binaries

**Secrets — excluded entirely:** all `auth.json` (codex, commandcode, pi, opencodex), `.gemini/oauth_creds.json`, `.gemini/google_accounts.json`, `.opencodex/` CA keys/tokens/salts, `.paseo/daemon-keypair.json`, `.agentmemory/secret` + `.env`, `.omniroute/.env`, `.9router/mitm/rootCA.key`, `.headroom` token, SSH keys. `.continue/config.yaml` and MCP configs are included **redacted**.

**Whitelisted (content sampled):** codex plugins (manifests/docs only), BMAD modules (md/yaml/csv only) — vendor binaries and source trees excluded.

---

*Regenerate: see `extraction-log.tsv` for the exact source of every artifact (paths under `~`).*
