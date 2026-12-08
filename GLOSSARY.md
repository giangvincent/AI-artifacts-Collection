# AI Skills · Extensions · Plugins

A portability archive of agent automations extracted from every AI agent installed on
one machine. This glossary fixes the vocabulary the rest of the repo and
[`docs/AUTOMATIONS.md`](./docs/AUTOMATIONS.md) depend on, because "automation" alone
is not precise enough to work with.

## Language

**Runtime layer**:
The set of things that actually execute without the agent choosing to run them —
hooks, mods, MCP servers, scheduled jobs. This is what "automation" means in this
repo.
_Avoid_: extension, plugin, tooling

**Hook**:
A shell command an agent runs automatically at a lifecycle event, before or after a
tool call. Host-specific: each agent uses its own payload schema and its own event
names.
_Avoid_: plugin, mod, middleware

**Mod**:
A TypeScript file that extends Command Code itself — it can add commands, renderers,
status lines, flags, and lifecycle callbacks. Command Code's plugin unit. Not a
plugin, not a hook.
_Avoid_: plugin, extension, hook

**Rule**:
A configuration file that changes agent behaviour without executing anything: a
Codex permission allowlist, or a Cursor/`.mdc` model assignment.
_Avoid_: hook, mod, instruction

**Instruction file**:
A markdown file an agent loads into its standing context (`AGENTS.md`, `CLAUDE.md`,
`GEMINI.md`, `RTK.md`). Shapes what the agent thinks; runs nothing.
_Avoid_: rule, skill, hook

**Skill**:
A folder with a `SKILL.md` that an agent loads on demand to follow a procedure.
Documented in [`docs/WORKFLOWS.md`](./docs/WORKFLOWS.md).
_Avoid_: workflow, automation, command

**Plugin**:
A directory bundling skills, agents, and manifests for one host ecosystem
(Claude Code, Codex, Cursor). A packaging format, not a runtime behaviour.
_Avoid_: mod, extension, skill

**MCP server**:
An external process exposing tools to an agent over a protocol. Gives the agent
capability; does not by itself run on a trigger.
_Avoid_: hook, plugin, tool

**Scheduled job**:
A task an agent runs at a wall-clock cadence without being asked in the moment.
_Avoid_: loop, automation, cron job

**Scheduled task**:
The same idea as a scheduled job, but specifically Codex's "Scheduled" feature.
Managed only in the ChatGPT desktop app or on the web — the Codex CLI cannot create
or list these.
_Avoid_: scheduled job, cron job

**Drift**:
The difference between what this repo archived on 2026-11-17 and what the live
machine actually does now. Tracked in the drift table of
[`docs/AUTOMATIONS.md`](./docs/AUTOMATIONS.md).
_Avoid_: staleness, out of date

**Live status**:
The state of an automation on the machine right now — working, broken, dormant, or
not installed. Distinct from what the archive records.
_Avoid_: status, state

**Archive**:
This repo's role: a point-in-time record of what was extracted, kept intact as
provenance. It is not a live mirror of any machine.
_Avoid_: mirror, sync, backup

**Capture**:
The `@agentmemory/agentmemory` plugin's 12 hooks and 17 skills, installed into an
agent so it records sessions automatically.
_Avoid_: hook, plugin

**Verified agent loop bundle**:
The portable, host-agnostic "done" contract in this repo: spec
[`docs/specs/verified-agent-loop.md`](./docs/specs/verified-agent-loop.md), orchestrator skill
`agent-loop` (`/agent-loop`), and standalone skill `verify` (`/verify`),
implementing five invariants by name — P1 Verification-First, P2 User-Centric Simulation,
P3 Adversarial Grading, P4 Safety Gatekeeping, P5 Deterministic Error Correction.
_Avoid_: workflow, pipeline, checklist

**Verified agent loop (automation)** (automation-loop bundle):
A refinement of the verified agent loop bundle by reference: spec
[`docs/specs/automation-loop.md`](./docs/specs/automation-loop.md), same orchestrator skill
`agent-loop` (`/agent-loop`) and standalone skill `verify` (`/verify`),
adding a machine-readable envelope (Markdown + YAML frontmatter, versioned, optimistic
concurrency), a phase runner over the refined phase loop (plan → build → test → merge →
review → self-improvement → plan), a merge phase gated by P4 (merge-ready only — never auto-merge, never push a merge; opt-in flag documented at host-adapter level),
revert-commit rollback), and a self-improvement phase producing revised-plan proposals for
human approval. Invariants P1–P5 retained by name.
_Avoid_: workflow, pipeline, checklist
