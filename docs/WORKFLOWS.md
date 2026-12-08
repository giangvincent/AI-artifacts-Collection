# Daily Workflows: Which Skills to Combine

A map of the 280 installed skills onto the work you actually do. The problem with a
large collection is not a lack of capability — it is that every skill advertises itself,
so nothing signals "use this one". This document is the signal.

**Rule of thumb:** one flow per session. A flow is a path through skills. Do not mix
the pstack flow with the Matt Pocock flow in the same piece of work; they overlap and
will fight over who owns the session.

---

## The two stacks you own

| Stack | Shape | Use it for |
|---|---|---|
| **Matt Pocock** (`/grill-with-docs`, `/to-spec`, `/to-tickets`, `/implement`, `/tdd`, `/code-review`, `/diagnosing-bugs`, `/triage`, `/wayfinder`) | A pipeline of small, composable steps. Explicit, documented, leaves a paper trail (`GLOSSARY.md`, ADRs, specs on a tracker). | Anything a **team** touches, or that outlives the chat. |
| **pstack** (`/poteto-mode` → playbooks, `/architect`, `/arena`, `/swarm`, `/interrogate`, `/blast-radius`) | One command that picks a playbook for you. Opinionated, heavy, multi-model, leaves a decision trail in the transcript. | Anything **you** drive alone where you want maximum rigour per token. |

Both are good. They overlap in the middle. The split is *who reviews the work later*.

**Everything else you installed is vocabulary, not workflow.** These do not run as
flows; they get pulled in by a flow or read directly:

- `ponytail`, `karpathy-guidelines` — standing style rules, already in your AGENTS.md
- `codebase-design`, `domain-modeling` — shared vocabulary for module shape and domain terms
- `typescript-best-practices`, `vercel-react-*`, `vue-best-practices`, `nodejs-backend-patterns`, `laravel-specialist` — stack rules, read when editing that stack
- `unslop`, `technical-writing`, `writing-*` — prose quality
- `floorplan` — a one-off map of a codebase, not a flow
- `openui` — a stack guide for OpenUI apps, not a flow
- `security-audit`, `code-review-and-quality`, `performance-optimization` — occasional single-purpose passes
- `caveman*`, `paseo*`, `laya-*`, `merlin-*` — personal tooling, off the main path

---

## Verified agent loop bundle

A phase-gated "done" contract that sits *beside* the two stacks above rather than
replacing them: orchestrator [`/agent-loop`](../skills/agent-loop/SKILL.md)
runs Intake → Gate → Build → Prove → Judge → Done (with a Correct loop-back) over a
shared, pointer-friendly artifact envelope; standalone [`/verify`](../skills/verify/SKILL.md)
owns the Prove phase. It implements five invariants by name — **P1 Verification-First**,
**P2 User-Centric Simulation**, **P3 Adversarial Grading**, **P4 Safety Gatekeeping**,
**P5 Deterministic Error Correction** — referencing existing skills (`principle-prove-it-works`,
`show-me-your-work`, `pstack-tdd`, `principle-never-block-on-the-human`) by name without
copying their rules. Spec: [`docs/specs/verified-agent-loop.md`](./specs/verified-agent-loop.md).
Use it when "done" must be proven against the real artifact instead of a proxy.

## Automation loop bundle

A refinement of the verified agent loop bundle above, by reference (no rules
copied): orchestrator [`/agent-loop`](../skills/agent-loop/SKILL.md)
gains a machine-readable envelope (Markdown + YAML frontmatter, versioned,
optimistic concurrency) and a phase runner over the refined phase loop (plan →
build → test → merge → review → self-improvement → plan).
[`/verify`](../skills/verify/SKILL.md) still owns the Prove phase. Adds a merge
phase gated by P4 (merge-ready only; never auto-merge, never push a merge; revert-commit rollback) and a
self-improvement phase that produces revised-plan proposals for human approval.
Invariants P1–P5 retained by name. Spec:
[`docs/specs/automation-loop.md`](./specs/automation-loop.md). Use it when the loop
must run unattended or resume from a machine-readable envelope.

## Before anything else: two prerequisites

Both stacks assume a repo is configured. Without these, several skills will bail out
and tell you to run the setup.

```bash
/setup-matt-pocock-skills     # once per repo: issue tracker, triage labels, docs/agents/
```

### pstack: it runs, but its model defaults do not

**Correction to an earlier claim in this document.** pstack *is* installed and usable in
Command Code. Measured, not assumed:

- All 28 pstack skills load (`poteto-mode`, `architect`, `arena`, `swarm`, `interrogate`,
  `blast-radius`, `figure-it-out`, the 24 `principle-*` rules, and more).
- The `poteto-agent` subagent spawns and completes successfully.
- The playbooks themselves are plain markdown instructions and run fine.

What needed fixing was the **model configuration**, and it is now fixed.

**The original problem.** pstack writes per-role models to `~/.cursor/rules/pstack-models.mdc`
and reads that exact path. That file did not exist, so pstack fell back to hardcoded
defaults like `claude-opus-5-5-xhigh-fast` — and the effort suffix is part of the slug in
pstack's format but not in Command Code's. Command Code rejected it: `configured with an
unknown model`. Even with the suffix stripped, `claude-opus-5-5` and `claude-fable-5-2`
return `403 MODEL_NOT_IN_PLAN` (Max tier), and `google/gemini-4-neon` the same (Pro+).

**The fix.** `~/.cursor/rules/pstack-models.mdc` now maps every role to a GOAT model,
tracked in this repo at [`rules/pstack-models.mdc`](../rules/pstack-models.mdc):

| pstack role | Model | Why |
|---|---|---|
| `feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb` | `z-ai/glm-5.3-flash` | your daily default; $0.15/$0.5 per Mtok |
| `judgment and prose` | `minimax/minimax-m3.1-flash` | your other daily default; only GOAT model with `xhigh` |
| `arena runners`, `arena cross-judge pool`, `interrogate reviewers` | GLM + MiniMax + DeepSeek | three vendors, so the cross-judge still gets a different vendor from the parent |
| `swarm workers` | `xiaomi/mimo-v2.6-flash` | your background-job model; cheapest output at $0.28/Mtok |

Cost against what pstack wanted: Opus 5.5 is $4/$20 per Mtok, Fable 5.2 is $8/$40. Your
four models are $0.14–$0.15 in and $0.28–$0.6 out — roughly **25–70x cheaper**.

**Two things to know:**

1. **Do not run `/setup-pstack`.** It rewrites the rule file with Cursor-format slugs
   (effort baked into the id), which Command Code rejects. Edit the file by hand.
2. **Effort is set on the agent, not in the slug.** Command Code splits model and effort,
   so `~/.commandcode/agents/poteto-agent.md` carries `reasoningEffort: high` instead of a
   `model:` line. All four models support `high` (GLM and DeepSeek also offer `max`;
   MiniMax additionally offers `xhigh`; MiMo has no effort setting).

**What you lose.** The judge panel is now three cheap models instead of Opus plus a
cross-vendor Fable or Gemini. The *structure* of the bakeoff survives — arena still runs
candidates in parallel and still has a cross-vendor judge — but every seat is now a flash
model. For a genuinely contested design, that is a real downgrade; raise the two `arena`
lines to `claude-sonnet-5-5` when the decision matters more than the cost.

**One more port, for the multi-model flows.** pstack's `swarm`, `arena`, `interrogate` and
`how` skills all spawn `subagent_type: generalPurpose`, which is Cursor's name for its
default agent. Command Code ships that agent as `general`, so the literal call fails with
`Unknown subagent_type: generalPurpose`. Two files in
[`agents/`](../agents/) fix it:

- `generalPurpose.md` — a shim agent with the same name and role, so pstack's calls
  resolve unchanged. Tracked in this repo, installed to `~/.commandcode/agents/`.
- `poteto-agent.md` — pstack's own delegate agent, ported: `is_background` → `background`,
  the invalid Cursor model slug replaced with `reasoningEffort: high`, and the plugin
  search path pointed at `~/.commandcode/pstack/` instead of `~/.cursor/plugins/`.

Verified by spawning every role's model through the shim: GLM, MiniMax, DeepSeek and
MiMo all complete.

---

## 1. Greenfield project

The hardest case, because there is no code to read and no failing test to lean on.

**Use the Matt Pocock flow.** pstack's `figure-it-out` is for when you *cannot* hold the
idea in one session, and a greenfield project usually fits.

```
/grill-with-docs        # interview: what, for whom, what shape
        ↓
/to-spec                # synthesize into a spec, publish to tracker
        ↓
/to-tickets             # tracer-bullet vertical slices with blocking edges
        ↓
/implement              # per ticket, clear context between each
        ↓
/code-review            # per ticket, inside /implement
```

Details:

1. **`/grill-with-docs`** — the interview. It leaves `GLOSSARY.md` and ADRs behind, which
   is exactly what you want at the start, because those become the vocabulary every later
   step uses. Do not skip to code here.
2. **`/to-spec`** — no second interview, it synthesizes what you already discussed.
   It proposes the **test seams** and asks you to confirm them. This is the one decision
   worth slowing down for: seams chosen here are the seams you live with.
3. **`/to-tickets`** — slices that each cut through the whole stack (tracer bullets),
   not horizontal layers. Each declares what blocks it.
4. **`/implement`** per ticket, in a **fresh context** each time. Use `/clear` between
   tickets. The ticket is self-contained; the context is disposable.

**Greenfield shortcuts:** if the whole thing is one session's work, skip `/to-spec` and
`/to-tickets` and just `/implement` in the same window. If it is too big for one session
at all, use `/wayfinder` (see below) instead of `/grill-with-docs`.

**pstack alternative, for solo work with high rigour:**

```
/poteto-mode feature <what you're building>
```

It routes to the Feature playbook, which does architect → throughput checkpoint →
delegate → verify → ordered commits → PR. It is one command instead of four, and it
fans out subagents. Choose it when you trust the agent with the whole arc.

---

## 2. Brownfield project (unfamiliar codebase)

**Use the floorplan first, then the Matt Pocock flow.** This is the case the floorplan
skill exists for.

```
/floorplan              # draw the map: parts, files, routes, screens, health check
        ↓              # read the map, then pick the seams
/grill-with-docs        # interview about the change, now grounded in the map
        ↓
/to-spec → /to-tickets → /implement
```

`/floorplan` gives you a plain-English map plus a **health check** that flags exposed
keys, open endpoints and fakeable webhooks. That health check is worth running on its
own in any brownfield repo, independent of whether you build anything.

After the map exists, `update the floorplan` re-reads only what changed.

**pstack alternative:**

```
/poteto-mode            # then let it pick a playbook
/how                    # "how does X work" — code walkthrough before changing it
/why                    # "why is it shaped this way" — regression history
```

`/how` and `/why` are the two that tell you *why* the code looks strange. Use them before
your first change in an unfamiliar area. They are cheap and they prevent the classic
brownfield mistake: "why is this weird?" answered by rewriting it.

---

## 3. Feature development

The most common piece of work. Two paths depending on size.

### Small or medium (one session)

```
/grill-with-docs        # sharpen the idea, in-repo, leaves glossary/ADR
        ↓
/implement              # drives /tdd per seam, then /code-review
```

Stop there. `/implement` already calls `/tdd` and `/code-review`. Do not add more steps;
that is where "too many things turn out give me vague workflows" comes from.

If the shape is not obvious before you write code, insert **`/architect`** (pstack) or
**`/prototype`** (Matt Pocock). `/prototype` is the better one when the question is
"does this state model feel right" — it answers with throwaway code instead of debate.

### Large or multi-session

```
/grill-with-docs → /to-spec → /to-tickets
        ↓
/implement-spec         # whole spec, parallel implementers on the ready frontier,
                        # one integration branch
```

`/implement-spec` orchestrates the build for you. `/implement` per ticket is the manual
version where you drive each ticket yourself. Pick one, not both.

### pstack alternative

```
/poteto-mode feature <what>
```

Runs the same arc with the Feature playbook and a throughput checkpoint: blocking first
steps, independent workstreams, shared mutable state, smallest safe decomposition. It
also mandates `/arena` when the implementation admits more than one valid shape — three
candidates, a cross-judge picks a base. That is the sharpest tool you own for "I could
build this three ways and I want to be sure."

**Rule:** use `/arena` when you cannot name the shape in one sentence. Do not use it
for anything mechanical.

---

## 4. Bug fixing

Two entirely different bugs, two different flows.

### The obvious bug (you know where it is)

```
/poteto-mode            # → Bug fix playbook
```

or, if you prefer explicit steps:

```
1. write the failing test        (or the repro script)
2. fix it
3. /code-review
```

### The hard bug (it resists you)

**Use `/diagnosing-bugs`.** This is the single best skill you own for this case.

```
/diagnosing-bugs
```

It refuses to theorise until you have a **tight feedback loop** — one command that goes
red on *this* bug. It lists ten ways to build one, in order of preference (failing test,
curl script, CLI snapshot diff, headless browser, replayed trace, throwaway harness,
fuzz loop, bisection harness, differential loop, HITL script). Once the loop is tight, the
cause falls out.

Then `/retro` in the same session: what would have prevented this bug? Where the answer
is "there was no good seam to lock it down", that is a job for
`/improve-codebase-architecture`.

### pstack alternative

```
/poteto-mode            # → Bug fix playbook
```

The Bug fix playbook is stricter and I like it for stubborn bugs: it binary-searches the
cause, confirms the surviving mechanism with **runtime evidence** before touching code,
and stages the failing repro *before* the fix in git history.

### The "what could this break" check

After the fix, before you ship:

```
/blast-radius
```

It finds breakage beyond the diff, and — this is the part that matters — it refuses to
hand you a writeup that merely sounds right. It finds the one or two facts the safety
argument depends on and **proves them by running real code**.

---

## 5. Code review

```
/code-review             # two axes in parallel: Standards + Spec
```

Give it a fixed point (`main`, a tag, a SHA). It runs two subagents in parallel so
neither pollutes the other's context. Standards reads your repo's documented standards;
Spec checks the diff against the originating issue.

For a change you are not confident about, or before a contested merge:

```
/interrogate             # adversarial review, findings only survive if a run proves them
```

`/interrogate` is the opposite posture from `/code-review`: `/code-review` looks for
deviations, `/interrogate` tries to break the thing. Every finding must come with a
command and its output. It reports; it does not fix.

**Before commit:** `/ponytail-review` (over-engineering only) and `/no-comments` (pstack).
`/deslop` is pstack's but lives in the sibling `cursor-team-kit` plugin, which you do not
have installed — `/no-comments` covers the same ground.

---

## 6. Refactoring

Distinct from a feature (adds behaviour) and from a bug fix (corrects it). Behaviour
must not change.

```
/poteto-mode            # → Refactoring playbook
```

The Refactoring playbook is the right tool because it starts by **pinning the contract**
— a characterization test or snapshot capturing current behaviour *before* any structure
moves. Then subtract before adding, migrate callers and delete the old API in the same
wave, and prove behaviour unchanged against the real artifact rather than "it compiles".

`/code-simplification` and `/ponytail-review` are lighter-weight single passes when the
cleanup is small.

---

## 7. Performance issues

```
/diagnosing-bugs         # the measurement discipline: build the loop first
```

then, before you report any number:

```
/benchmark-checklist    # what limits the number, and did you measure the work you think
```

`/benchmark-checklist` exists because a measured number that nobody can explain is
worse than no number. It forces you to name the limiter and rule out that you measured
something other than the intended work.

pstack's **`/poteto-mode perf-issue`** playbook is the heavier version: it benchmarks the
baseline first, then treats the optimization as a hypothesis with a proof obligation.

---

## 8. Incoming issues and PRs (not yours)

```
/triage                 # issue -> one of five triage states -> agent-ready brief
```

Only for issues **you did not create**: bug reports, incoming feature requests, external
PRs. Tickets that `/to-tickets` produced are already agent-ready — do not triage them.

For a batch of reports from a channel (Slack, email), the pstack automation pack has
`/setup-benny`, `/triage-issue-reports` and `/reproduce-and-fix-issues`, which chain
triage into reproduction. Only worth configuring if you actually receive them there.

---

## 9. Work too big for one session

```
/wayfinder              # charts a map of DECISION tickets on the tracker
```

This is the most cognitively demanding flow you own, and it is the right one for a
greenfield project or a feature build you cannot hold in your head. It produces
**decisions, not deliverables** — it charts the map, then resolves one decision ticket
per session until the way is clear, then hands off.

The handoff is `/to-spec` → `/to-tickets` → `/implement`. Do not loop the map straight
into `/implement`; that throws away the linked decisions.

Use `/wayfinder` when the idea is too big for one session. Use `/grill-with-docs` for
everything smaller. Using wayfinder on a well-scoped feature is the most common way
people end up with a vague workflow.

---

## 10. Understanding unfamiliar code

Not a flow — a lookup table.

| Question | Skill |
|---|---|
| "how does this work" | `/how` |
| "why is it shaped this way" | `/why` |
| "what does this whole codebase look like" | `/floorplan` |
| "what could this change break" | `/blast-radius` |
| "explain this to me properly" | `/pstack-teach` (or `/teach` for the stateful multi-session version) |
| "what do I actually want" | `/in-your-own-words` |
| "show me the architecture of this project" | `/teach-arch` |

`/how` + `/why` together are the pair to reach for before your first change in an
unfamiliar area.

---

## 11. Writing

```
/technical-writing       # Diátaxis structure, docs-as-product
/unslop                 # cut AI tells
/pr                     # PR body: smallest visual, before/after evidence, door call
```

`/pr` is model-invoked: the agent reaches for it whenever it writes a PR body.

---

## 12. Codebase health (not feature work)

```
/improve-codebase-architecture    # survey: finds deepening opportunities
        ↓
/codebase-design                 # the bench you design the chosen one on
        ↓
/grill-with-docs                 # the chosen opportunity becomes an idea
```

`/ponytail-audit` is the fast, whole-repo over-engineering scan.

---

## `/grill-with-docs` vs `/grill-me`

Both are one-liners. That is the whole of each:

```md
# grill-me
Call the Skill tool with "grilling".

# grill-with-docs
Call the Skill tool twice, for "grilling" and "domain-modeling".
```

So the difference is exactly one extra skill, and it is worth understanding what that
extra skill buys you.

### The shared primitive: `/grilling`

Both routes run the same interview. It works as a **design tree**: every decision
branches into the decisions hanging off it. Each round it computes the **frontier** —
the questions whose prerequisites are already settled — and asks the *whole* frontier at
once, numbered, each with a recommended answer:

```
❓ **Q1** - **<question title>**: <body, may include choices>

➡️ <your recommended answer>
```

Then it waits. Your answers reshape the tree, which opens the next frontier.

Two rules make it bearable:

- **Facts are the agent's job, never yours.** If a question needs something from the
  environment — a file, a config value, a library's behaviour — the agent dispatches a
  subagent to find it rather than asking you. Only questions *downstream* of that lookup
  wait.
- **Decisions are yours.** It never picks for you. It recommends, you answer.

It finishes when the frontier is empty: every branch visited, nothing silently assumed.

### What `/domain-modeling` adds

`/domain-modeling` is the difference. While the interview runs, it does four things:

1. **Challenges your terms against `GLOSSARY.md`.** If you say "cancel the order" and the
   glossary defines cancellation differently, it stops you: "your glossary defines X, but
   you seem to mean Y."
2. **Sharpens fuzzy language.** "You're saying 'account' — do you mean the Customer or
   the User? Those are different things." It proposes a precise canonical term.
3. **Cross-references your claims against the code.** If you say partial cancellation is
   possible but the code cancels whole Orders, it surfaces the contradiction instead of
   letting you build on it.
4. **Writes it down as you go.** `GLOSSARY.md` is updated inline the moment a term
   resolves — not batched at the end. ADRs are offered sparingly, and only when all three
   hold: hard to reverse, surprising without context, and the result of a real trade-off.

The glossary stays free of implementation detail. It is a glossary and nothing else.

### Which one to use

| | `/grill-with-docs` | `/grill-me` |
|---|---|---|
| Calls | `grilling` + `domain-modeling` | `grilling` only |
| Leaves artifacts | `GLOSSARY.md`, `docs/adr/` | nothing |
| Needs a repo | yes (files to write) | no |
| Vocabulary fixed afterwards | yes, in the repo | no, only in the transcript |

**Use `/grill-with-docs` whenever you are in a working directory.** It runs the identical
interview and adds a paper trail. The paper trail is the point: the glossary it writes is
the vocabulary `/to-spec`, `/implement` and `/diagnosing-bugs` all read later, so terms
stay settled instead of being re-litigated in every later session.

**Use `/grill-me` only when there is no repo to leave things in** — sharpening a plan, a
design, a piece of writing, anything with no working directory under it.

Both are `disable-model-invocation: true`, so the agent will never reach for them on its
own. You type them.

### Is it always `/grill-with-docs` after `/setup-matt-pocock-skills`?

**No.** Two different things, and the ordering assumption is wrong in both directions.

`/setup-matt-pocock-skills` is **one-time per repo**. It sets the issue tracker, the
triage label vocabulary, and the docs layout that the *other* skills assume. Run it once
in each repo you work in, and never again. It is not a step in any flow.

`/grill-with-docs` is **one of several entry points**, and which one you want depends on
where the work came from:

| The work arrived as | Start at |
|---|---|
| Your own idea, in a repo | `/grill-with-docs` |
| Your own idea, no repo | `/grill-me` |
| A bug report from someone else | `/diagnosing-bugs` |
| An issue in the tracker | `/triage` |
| A pile of requests | `/triage` |
| Too big to hold in one session | `/wayfinder` |
| A codebase you do not know | `/floorplan` first, then `/grill-with-docs` |

`/grill-with-docs` is the front door for *your own ideas*. It is not the price of
admission to the other flows — bug fixing and triage have their own doors, and starting a
bug fix with a grilling interview would be wasted effort, because the decision you need
is not "what shape is this", it is "why does this break".

One more rule from the same family: `/grilling` on its own is the bare primitive, for when
you want the interview with no wrapper. `/grill-me` and `/grill-with-docs` are the two
named ways in. Reach for `/grilling` directly only when neither fits.

---

## Your session cheat sheet

| Situation | Command |
|---|---|
| Greenfield, one session | `/grill-with-docs` then `/implement` |
| Greenfield, many sessions | `/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement` |
| Greenfield, too big to hold | `/wayfinder` → `/to-spec` → `/to-tickets` → `/implement` |
| Unfamiliar codebase | `/floorplan` → `/grill-with-docs` → ... |
| Feature, small | `/grill-with-docs` → `/implement` |
| Feature, large | `/to-spec` → `/to-tickets` → `/implement-spec` |
| Feature, shape unclear | add `/prototype` or `/arena` before implementing |
| Bug, obvious | failing test → fix → `/code-review` |
| Bug, hard | `/diagnosing-bugs` → `/retro` |
| Refactor | `/poteto-mode` (Refactoring playbook) |
| Perf | `/diagnosing-bugs` → `/benchmark-checklist` |
| Review | `/code-review` |
| Stress-test | `/interrogate` |
| Incoming issue | `/triage` |
| "what could break" | `/blast-radius` |
| Docs | `/technical-writing`, `/unslop` |

---

## The rule that makes this work

**One flow per session, and stop at the end of it.**

The reason a big collection produces vague workflows is that every skill says it can
help, so the agent reaches for three of them and produces mush. Each flow above is a
complete path with a natural end. When the flow ends, the context is done — `/clear`,
or `/retro` if it went sideways.

Two skills are worth calling out as load-bearing:

- **`/grill-with-docs`** is the front door for almost everything that changes code.
  It is the one that makes the rest coherent, because it fixes the vocabulary.
- **`/diagnosing-bugs`** is the front door for everything that is broken. Its
  "tight feedback loop first" rule prevents most wasted debugging sessions.

Everything else is a specialist you call when you know you need it.
