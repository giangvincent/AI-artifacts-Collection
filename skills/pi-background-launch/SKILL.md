---
name: pi-background-launch
description: Start a tracked background agent run with the Pi CLI on a free-first recommended model, routed through the local laya-control daemon. Use when asked to run, launch, or delegate a task in the background with Pi, or to run a task on a free Pi model.
argument-hint: "<task description>"
---

# Pi Background Launch

Route a task, pick a free-first Pi model, and start **one** tracked background
run using the `pi` CLI as the agent.

## Guard — read before launching

- If `LAYA_ROUTED=1`, **stop**. You are already inside a delegated run.
- Launch exactly one run per request.
- If `confidence_gates.require_user_confirmation` is true, confirm first.
  If `require_plan` is true, say a plan is expected before launching.
- Do not launch for exploratory tasks ("explain", "find", "audit"). Those
  belong to `pi-model-recommend`.

## Prerequisite

```bash
curl -s -m 5 http://127.0.0.1:8765/api/status >/dev/null && echo up || echo down
```

Also confirm `pi` is reachable — the daemon spawns it as a subprocess, so it
must be on the PATH the daemon inherited:

```bash
pi --list-models >/dev/null && echo "pi ok" || echo "pi unavailable"
```

If either check fails, say so and stop.

## Steps

1. **Resolve the launcher binary.**

```bash
LAYA_CONTROL="$(command -v laya-control || true)"
# Known local install — adjust if this project moves.
[ -n "$LAYA_CONTROL" ] || LAYA_CONTROL="$HOME/Documents/personal-temp/laya-mcp-control 2/.venv/bin/laya-control"
```

2. **Resolve the project id for the current repository.** Never hardcode it.

```bash
PROJECT_ID="$(curl -s http://127.0.0.1:8765/api/projects | python3 -c '
import json,sys,os
root=os.getcwd()
for p in json.load(sys.stdin)["items"]:
    if p["root_path"] == root: print(p["id"]); break')"
```

If empty, register and retry:

```bash
curl -s -X POST http://127.0.0.1:8765/api/projects \
  -H 'Content-Type: application/json' -d "{\"root_path\":\"$PWD\"}"
```

3. **Route the task and read the Pi recommendation:**

```bash
curl -s -X POST http://127.0.0.1:8765/api/route-task \
  -H 'Content-Type: application/json' \
  -d "{\"project_id\":$PROJECT_ID,\"task\":\"<complete task>\",\"top_k\":8}" \
| python3 -c 'import json,sys; r=json.load(sys.stdin)["pi_model_recommendations"]; print(r.get("recommended_model"), r.get("status"))'
```

4. **Choose the model**, in this order:

   - `pi_model_recommendations.recommended_model` (first free, available)
   - if `null`, the first `paid_and_available` entry's `id` — and tell the
     user nothing free was available
   - if `status != "ok"`, do **not** guess. Fall back to letting the launcher
     resolve Pi itself by omitting `--model`, and report the error.

5. **Start the run:**

```bash
"$LAYA_CONTROL" run \
  --agent pi \
  --project-id "$PROJECT_ID" \
  --cwd "$PWD" \
  --task "<complete task, with constraints and acceptance criteria>" \
  --model "<chosen pi model id>" \
  --background
```

6. **Report the run id** and hand back:

```bash
"$LAYA_CONTROL" runs
"$LAYA_CONTROL" status <RUN_ID>
"$LAYA_CONTROL" logs <RUN_ID>
tail -f ~/.laya-mcp-control/runs/<RUN_ID>.jsonl
```

## Rules

- The task string must be self-contained — the worker does not see this
  conversation. Include the requirement, constraints, and acceptance criteria.
- `--model` pins the model. The launcher still routes internally to build the
  handoff document, so expect two `/api/route-task` calls per launch.
- Pi model ids include the provider prefix (`cline/...`). Pass the full
  `id` value, not the bare `model` value.
- Do not claim success. The run starts `queued`; verify with `status`/`logs`
  and the resulting diff before reporting an outcome.
- If the model turns out to be unusable, the run fails rather than silently
  falling back — check the logs and re-launch with a different model.
