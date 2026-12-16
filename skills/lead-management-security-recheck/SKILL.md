---
name: lead-management-security-recheck
description: Run the bounded, read-only lead-management-tool Drupal security recheck when asked for a concise manual or recurring scan with no remediation.
argument-hint: "[working-directory]"
user-invocable: false
allowed-tools: Read, Grep, Glob, Bash
---

# Lead-management-tool security recheck

## When to use

Use for a requested bounded security recheck in `/Users/giangvincent/Documents/dplusc/lead-management-tool`, especially a low-token/manual or recurring scan. Do not use for remediation, dependency updates, installs, auto-fixes, or an expanded runtime test suite unless explicitly authorized.

## Inputs and context

1. Confirm the target is `$ARGUMENTS` or the lead-management-tool checkout, and read its Git status first.
2. Preserve the requested exclusions: no PHPUnit, ECS auto-fix, deprecated TRIO scanning, dependency changes, or watch/serve/dev scripts.
3. Read `MEMORY.md` for accepted findings before reporting them as new: the API-token configuration, `User::load(1)`, and `accessCheck(false)` patterns are accepted unless their code changed.

## Procedure

1. Run `git -c core.fsmonitor=false status --short` and the equivalent diff command if Git fsmonitor fails. Run focused source checks with wrapper-compatible commands: use `rtk proxy find` and `rtk proxy rg` with separate `-e` expressions when using rtk; use `rg --pcre2` for look-around patterns.
2. Run PHP syntax checks under `web/modules/custom`, excluding deprecated/disabled `trio`; discover custom `package.json` files while pruning `node_modules`.
3. Run each existing non-interactive package validation script. The current Thermomix package uses `npm run build --prefix web/themes/custom/thermomix` (`grunt build`).
4. When DDEV is available, run `ddev exec composer audit --locked`, `ddev exec composer validate --no-check-publish`, and npm audit only for a discovered custom package with a lockfile.
5. Report only new actionable findings, dependency advisories, syntax failures, or blocked scan commands. Stay quiet on unchanged success; do not modify the checkout.

## Efficiency plan

- Use the prior accepted-findings list as a first filter; do not redo a broad token-heavy scan.
- Cache the discovered package list for this run. Current evidence found only `web/themes/custom/thermomix/package-lock.json`.
- If Docker socket access fails once, mark DDEV dependency checks blocked/unverified and stop retrying them in the same environment.

## Pitfalls and fixes

- `permission denied while trying to connect to the Docker API at unix:///Users/giangvincent/.docker/run/docker.sock` -> dependency audit is incomplete, not clean; rerun only after Docker/DDEV socket access is restored.
- rtk `find`/`grep` option errors -> use `rtk proxy find` or `rtk proxy rg`, with separate `-e` patterns rather than unsupported/misordered options.
- `.git/fsmonitor--daemon.ipc` error -> add `-c core.fsmonitor=false` to the Git command. Ripgrep rejects look-around -> rerun the same expression with `--pcre2`.
- A known sensitive token appears in source -> never print it; report only if it is a new or changed finding under the agreed audit policy.

## Verification checklist

- Git status was inspected and no files were changed.
- PHP syntax and each discovered non-interactive build/check either passed or are reported as failures.
- Every dependency-audit result is classified as clean, advisory, or blocked/unverified.
- Final report contains no secrets and no repeated accepted finding unless its code changed.
