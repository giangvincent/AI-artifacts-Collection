---
name: pi-model-recommend
description: Recommend a Pi CLI model for a coding task, prioritising free and currently available models and collapsing models offered by several providers into one entry. Use when asked which Pi model to use, to pick a free Pi model, or to compare Pi model options.
argument-hint: "<task description>"
---

# Pi Model Recommend

Return the recommended Pi model for a task from the live `pi --list-models`
registry, free and available first.

**This skill is advisory. It never launches or switches anything.**

## Why the ranking looks like this

Pi publishes **no intelligence scores** for its models, so unlike the Command
Code catalog there is no quality floor to rank against. Cost is the only
reliable signal, so the rule is: free and available first, then paid.

`pi --list-models` is a 6-column table:

```
provider            model                              context  max-out  thinking  images
cline               apodex/apodex-1.1-mini:free         262.1K   235.9K   yes       no
```

Pi is also a router: the *same* model is usually offered by several providers
(`poolside/laguna-s-2.1:free` comes from `cline`, `kilo`, and `openrouter`).
Entries are therefore deduplicated by model, with the offering providers listed.

## Steps

1. **Check the daemon.**

```bash
curl -s -m 5 http://127.0.0.1:8765/api/status >/dev/null && echo up || echo down
```

If it is down, say so and stop.

2. **Get the recommendation.** Prefer the `laya_decide` MCP tool with
   `include_model_catalog=true`; read `model_catalog.pi`. Otherwise:

```bash
curl -s -X POST http://127.0.0.1:8765/api/decide \
  -H 'Content-Type: application/json' \
  -d '{"state":{"task":"<task>"},"questions":{},"include_model_catalog":true}' \
| python3 -c 'import json,sys; print(json.dumps(json.load(sys.stdin)["model_catalog"]["pi"], indent=2))'
```

`route_coding_task` also returns the same block as `pi_model_recommendations`.

3. **Handle the error case.** If `pi.status != "ok"`, report `pi.error` and
   stop. The usual causes are the `pi` CLI missing from the PATH of the process
   that started the daemon, or a non-zero exit from `pi --list-models`.

## Reading the result

- `recommended_model` — the first free, available model. `null` means nothing
  free is available; fall back to the top of `paid_and_available` and say so.
- `free_and_available` — free models, listing order, deduplicated. Each entry
  carries `providers`, `context`, `max_output`, `thinking`, and `images`.
- `unconfirmed_free` — models with "free" in the id but no `:free`/`-free`
  suffix, e.g. `kilo/kilo-auto/free`. These are **not** counted as free; surface
  them separately and let the user decide.
- `paid_and_available` — bounded to 25 entries; `paid_and_available_total` is
  the real count and `paid_truncated` flags the cut.

## Output

Report the recommended model, then the free options with their provider list
and `thinking`/`images`/`context` so the user can pick between them. Mention
`unconfirmed_free` and the paid count when non-zero.

## Rules

- Never invent an intelligence score or a price for a Pi model. Pi publishes
  neither; `:free` is the only cost signal available.
- Do not treat `unconfirmed_free` entries as free. `openrouter/free` and
  `kilo/kilo-auto/free` have no suffix marker.
- `pi --list-models` results are not perfectly stable — the same model can be
  listed in one call and missing from the next. If a model the user expected is
  absent, say the listing is best-effort rather than asserting it is gone.
- When the user wants to run the task, hand off to `pi-background-launch`.
