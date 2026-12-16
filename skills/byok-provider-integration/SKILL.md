---
name: byok-provider-integration
description: "Use when wiring BYOK AI providers across apps."
version: 1.0.0
metadata:
  hermes:
    tags: [security, ai-providers, ssrf, byok]
    related_skills: [security-and-hardening]
---

# BYOK Provider Integration

## When to use

- An app must let users bring their own model provider keys (OpenAI, Anthropic, OpenRouter, a custom OpenAI-compatible endpoint).
- An operator/shared model key is being replaced by per-user BYOK.
- One service owns the provider rows and another service (chat, agent, skills) consumes them.
- A BYOK change is being reviewed for security, or a provider key could reach a browser, a log, or another user's request.

## Core model: one owner, one bridge, one resolver

- **Owner** — the service that stores provider rows (encrypted key, base URL, default model, thinking type, enabled flag) and owns the management UI.
- **Bridge** — a server-to-server endpoint on the owner that returns the user's enabled providers, the decrypted key and the model list. Never a user-session endpoint, never browser-reachable.
- **Resolver** — one module in the consumer that maps a provider slug to `{ baseURL, wire, key, modelId }`. Every chat, skill and agent path goes through it.

The consumer never stores the key. No second copy of the provider table, no mirror row, no encrypted duplicate.

## Procedure

1. **Inventory every existing path** before changing anything: operator/shared key env vars, a local credential table, model catalogs, agent sandbox env, tests and deploy scripts. Name the single source of truth and record the decision in an ADR.
2. **Owner: add the bridge endpoints.**
   - Reuse the service's existing server-to-server auth pattern (a hashed server key in a header), not the user session.
   - Scope strictly to the requested `user_id`; return only enabled rows; decrypt server-side; include the base URL and default model.
   - Refactor the provider model-fetch into one shared method used by both the user endpoint and the server endpoint.
   - Keep the key out of logs, error messages and any JSON a browser can read.
3. **Consumer: write one bridge module** (`listUserAiProviders`, `loadUserAiProvider`, `listProviderModels`). Fail-soft for pickers (empty list), fail-closed for generation (null blocks the send).
4. **Resolution:** map driver → wire (`anthropic` → Anthropic Messages, else Chat Completions), take the base URL from the owner, validate it (see SSRF below), and build the provider per request.
5. **Delete the operator path completely:** env var, its schema entry, its resolver branch, its provider cache, its tests. A user with no provider gets a clear empty state, not a silent fallback.
6. **Agent/sandbox paths** need the same treatment: resolve the user's provider, forward credentials by environment-variable *name* (never value in argv), allowlist the provider host in the sandbox network policy, and set the model through the CLI's own mechanism (e.g. an ACP `session/set_model` request) rather than assuming an env var.
7. **UX:** one empty state for "no provider configured" with a link to the owner's management page, and a distinct one for "provider configured but returned no models". Disable the composer only when nothing can run.
8. **Deprecate, don't drop:** leave legacy tables in place (with a comment saying they are historical) until an operator-approved destructive migration. Never drop a table as a side effect of a feature change.
9. **Tests:** bridge auth and scoping, SSRF refusals, provider env mapping, and a consumer unit test that no key appears in props. Adapt DB-gated suites; do not leave a skipped suite that would fail if enabled.
10. **Docs and env templates:** remove the operator key from `.env.example` and `.env.production.example`; document any private-host opt-in; update the deploy runbook so an operator does not re-add the old key.

## Pitfalls

- **An empty DNS answer is not a public host.** Treat `[]` as "could not verify", never as allowed. Decide explicitly: refuse, or allow only because the fetch will fail anyway.
- **Resolve both address families.** `gethostbynamel` (PHP) and similar helpers are IPv4-only; an IPv6 literal or AAAA-only host bypasses the guard. Add AAAA resolution and handle IP literals directly.
- **Normalize before classifying.** URL parsers return IPv6 hosts bracketed (`[::1]`); strip brackets, lowercase, and unwrap IPv4-mapped IPv6 (`::ffff:127.0.0.1`) to its IPv4 form. Refuse loopback, unspecified, ULA (`fc00::/7`), link-local (`fe80::/10`), private, CGNAT and metadata ranges.
- **Guard both hops.** The service that stores a user-supplied base URL and the service that fetches it each need the check; a value accepted by one is fetched by the other.
- **argv is world-readable.** Pass a key to a child process through the environment by name, never as a command-line value.
- **Never cache a provider client built from a per-user key.** A process-wide cache hands one user's key to the next request. Build per request.
- **Deleting a credential store must not delete its security guard.** If the guard module is still the gate for the new key source, keep it and keep its tests.
- **A bridge that returns disabled providers leaks keys for no reason.** Filter `enabled` in the query, and refuse model fetches for disabled rows too.
- **Old selections must degrade, not crash.** Conversations storing legacy credential ids should surface "pick a model" and let the user re-select.
- **Dropping the local model-list check** means the provider's own error is the backstop; say so in the plan instead of pretending validation still exists.

## Hermes tooling notes

- Writing code that references a class ending in `ApiKey` followed by `::method` through `patch`/`write_file` can land on disk as `ApiKey:***(` — the content redactor reads `Key::<token>` as a secret assignment. Alias the import to a name that does not end in `Key` (`use App\Models\ServerApiKey as TrustedServer;`) and use the alias.
- `write_file` refuses to overwrite an existing file when the only prior read was redacted or partial. Use `patch` for existing files; replace wholesale through the terminal only when necessary.

## Verification checklist

- [ ] No operator-key env var remains in `src`, `tests` or `scripts` (historical docs/ADRs may keep records).
- [ ] Bridge endpoint: 401 without/wrong server key, per-user scoping, enabled rows only, key present for that user only, unknown provider 404, models normalized.
- [ ] SSRF: IPv4 private, IPv6 loopback literal, IPv4-mapped, private-resolving hostname all refused; public host accepted; private allowed only by explicit config.
- [ ] No provider client cache; key never in a client prop, log or error string.
- [ ] Agent sandbox receives env by name and the provider host is allowlisted.
- [ ] Typecheck, unit tests, production build and the owner-service focused tests pass; no destructive migration.

See `references/ssrf-guard.md` for the address-class table and the test matrix.
