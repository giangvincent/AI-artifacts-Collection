# Does an agent-spawned server survive session end?

Research for GitHub issue #38 (wayfinder research), child of #37. Question: does a long-lived child process spawned by a Command Code agent session (a background shell task, or `nohup node server.js &` from a shell command) survive after that agent session ends — or does the harness reap the process tree on session end / app exit? This decides whether a skill that auto-launches a localhost monitor must (a) re-launch on resume, (b) treat the process as an orphan risk, or (c) both.

## Summary

- **Background shell tasks (`shell_command` with `run_in_background: true`, i.e. `monitor_command`) survive session end and app exit.** The runtime spawns them with `detached: true` and never tracks them in the foreground child set, and neither `Harness.dispose()` nor the engine shutdown path calls `shell.killAll()` or `clearShellTasks()`. They are reparented to `launchd` (PID 1) when the engine exits. → **Orphan risk (b), plus liveness checks (c).**
- **A foreground `shell_command` is reaped on abort/exit while it is still tracked**, but once the command has returned, its PID is untracked; a process it backgrounded (`nohup ... &`, `... &`) is then untracked and survives session end the same way.
- The harness's only automatic reaping is `process.once("exit", killTrackedChildren)` in the node shell, which signals the **process group** of tracked foreground children. Background children are never in that set.
- Empirical check (one `sleep 300` background task) confirmed the spawned process is in its own process group (PGID == PID), parented to the Command Code engine helper, and detached. It was stopped cleanly with `kill_shell({ taskId })`.

## What the harness does (primary evidence)

All paths below are in `/Applications/Command Code.app/Contents/Resources/app/node_modules/@commandcode/harness/dist/index.js` unless noted.

### Foreground shell commands — tracked, reaped only while alive

`createNodeShell` → `run` spawns the child with its own process group:

- `detached: process.platform !== "win32"` (≈ line 6867).
- `trackChildProcess(child)` is called right after spawn (≈ line 6882), adding `child.pid` to `trackedChildPids` and installing `process.once("exit", killTrackedChildren)` via `ensureExitHandler()` (≈ lines 6485–6491).
- On completion/abort, `detach()` calls `untrackChildProcess(child)` (≈ line 6870), removing the PID from `trackedChildPids`.
- `killTrackedChildren()` (≈ lines 6496–6502) calls `hardKillTreeSync(pid)` for every tracked PID; `hardKillTreeSync` (≈ lines 6538–6546) sends `SIGKILL` to the whole process group (`process.kill(-pid, "SIGKILL")` on POSIX).

Consequence: a foreground command that is still running when the harness process exits is killed as a group. A foreground command that has already returned is **untracked**, so nothing reaps its descendants.

### Background shell tasks — detached, never tracked, not killed on exit

`spawnBackground` (≈ lines 6921–7006):

- `spawn2(command, [], { ..., shell: true, detached: true, stdio: ["ignore", "pipe", "pipe"], windowsHide: true })` (≈ lines 6927–6934).
- **No** `trackChildProcess(child)` call. The record stores `pid` and a `kill: () => killProcessTreeIfAlive(child)` (≈ lines 6949–6958) for manual `kill_shell` / `killBackground` only.
- `killProcessTreeIfAlive` (≈ lines 6555–6559) is the guarded reap used by manual stops; it is not invoked on session end.

`createNodeShell` returns `killAll: () => { for (const record of background.values()) record.kill(); }` (≈ lines 7038–7041), but this is only reachable if a caller invokes it.

### Session / app shutdown does not invoke task cleanup

- `endSession()` (≈ lines 9360–9382) clears telemetry/span state only; it does not touch shell tasks.
- `Harness.dispose()` (≈ lines 76377–76385) awaits `mcpRegistry.dispose()`, `cronTools.scheduler.stop()`, and a session-store flush. It does **not** call `shell.killAll()` or `clearShellTasks()`.
- The engine shutdown handler (app `out/main/engine.js`, `shutdown()` ≈ lines 38301–38339) calls `engine.dispose()` plus `settleWrites()`; no shell-task cleanup. `stopShellTaskById` is imported and used only for explicit user stops (≈ line 23463), not shutdown.
- App quit (app `out/main/index.js`, `before-quit` ≈ lines 6154–6163) calls `supervisor.stop()`, `drainEngine()` (→ engine shutdown), and `saveBeforeQuit()`; no `killAll`/`clearShellTasks`.
- `clearShellTasks()` (≈ lines 31352–31356) exists and is exported, but a search of the whole app bundle finds **no caller** outside the harness module. `killAll` on the node shell likewise has no caller on the shutdown path.

### Node exit handler is the only automatic reap, and it is foreground-only

`ensureExitHandler` / `killTrackedChildren` (≈ lines 6484–6502) is the sole `process.once("exit", …)` in the shell module. Because background tasks are never tracked, they are not covered by it. (A separate `killAllAtExit` / `liveChildren` set in the MCP stdio module, ≈ lines 63381–63403, covers MCP server children only.)

### Reference docs consulted

- `bundled/command-code-knowledge/reference/tools.md` (in the same dist): `run_in_background` is described as "Start detached; returns a task id + log path" (≈ line 174) and background tasks are "tracked" for output/kill purposes; no claim that they are reaped on session end.
- No bundled doc states that background shell tasks die with the session.

## Empirical observation

Performed in this session (no ports, no unrelated processes touched):

1. Started a trivial background task: `shell_command` with command `/bin/sleep 300`, `run_in_background: true`. Result: task id `s1ok71bt`, PID `50150`, log under the session shellout dir.
2. `ps -o pid,ppid,pgid,stat,command -p 50150` showed:
   - `PID 50150`, `PPID 93737` (the Command Code Helper node service that hosts the engine), `PGID 50150` (its own process group), `STAT Ss`.
   - It was not a child of the shell that invoked the tool; it was parented to the engine and ran in its own process group (detached).
3. The task was not present in the foreground `trackedChildPids` set (background path), and no shutdown path kills shell tasks, so on engine exit it would be reparented to `launchd` (PID 1) and keep running.
4. Cleanup performed: `kill_shell({ taskId: "s1ok71bt" })` terminated PID 50150 (verified with `ps`); no `sleep 300` remained. An earlier manual `sleep 300 &` (PIDs 34062/34064) was also cleaned up.

An earlier foreground `sleep 300` (run without `run_in_background`) timed out at 30s and was killed by the harness's abort path (`killProcessTree` → process-group `SIGTERM`/`SIGKILL`), confirming foreground children are reaped on abort while tracked.

**Not empirically verified (inferred from code only):** actual app-exit survival was not observed by quitting the app, to avoid disrupting the session; the inference rests on the absence of `killAll`/`clearShellTasks` calls on the shutdown path and on `detached: true`. Also unverified for the `nohup node server.js &` case specifically: whether the grandchild remains in the foreground shell's process group after that shell exits (inferred yes for `nohup` alone, which does not call `setsid`); a `setsid`/`nohup`+`disown` combination would detach fully and certainly survive.

## Assumption the launch contract should make

Assume **(c) both, biased toward (b) orphan risk**:

- **A monitor server launched via a background shell task (or any command that backgrounds a process) outlives the session and the app.** The launch contract must not assume the process died with the session, and must not blindly re-launch on resume (that creates duplicate listeners and port conflicts).
- **On resume, check liveness first** (by recorded PID via `kill -0`, and/or by probing the port) and reuse the existing process if alive; re-launch only if it is dead or unresponsive. Record the PID (and port) in session state / a pidfile so the operator and a future session can find and stop it.
- **Provide an explicit stop path** (the task id while in-session; the recorded PID/port after restart) because the harness will not reap it on session end or app exit. A crash of the harness/app leaves the process running for certain.
- **Foreground-launched backgrounding (`nohup ... &`) has the same orphan semantics** once the foreground command returns; treat identically.

This means the `/agent-loop` monitor launch contract should be idempotent: "ensure one instance listening on the port" rather than "start a server", with PID/port recorded for cleanup.
