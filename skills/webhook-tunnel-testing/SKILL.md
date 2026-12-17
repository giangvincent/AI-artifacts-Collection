---
name: webhook-tunnel-testing
version: 1
author: gvpixel
license: MIT
description: Use when real provider webhooks must reach a local app.
metadata:
  hermes:
    tags: [webhooks, tunnels, ddev, cloudflared, paddle, stripe, e2e-testing]
    related_skills: [playwright, paddle-sandbox-testing, laravel-specialist]
---

# Local webhook delivery via tunnels

## When to use

A provider must POST signed events to code running on this machine (payment checkout completion, subscription lifecycle, SaaS callbacks). Covers: opening the tunnel, re-pointing the provider's destination, smoke-testing the endpoint, and proving the event actually changed local state.

## Procedure

1. **Open the tunnel from the project root.** For a DDEV project: `cd <project-root> && ddev share --provider=cloudflared` (needs `brew install cloudflared`); it prints `Tunnel URL: https://<random>.trycloudflare.com`. Bare app: `cloudflared tunnel --url http://127.0.0.1:<port> --protocol http2`. Start it as a **tracked background process** — the quick tunnel dies with its process, so never wrap it in a `timeout N` foreground command that exits after printing the URL.
2. **Re-point the provider's destination and read it back.** For Paddle, destinations live under notification *settings*: `GET https://sandbox-api.paddle.com/notification-settings` to list, then `PATCH …/notification-settings/<ntfset_id>` with `{"destination":"<new-url>/path","active":true}` — the `GET …/destinations` subpath 400s `invalid_url`. Verify with an independent GET; a PATCH response is not verification.
3. **Smoke-test through the tunnel before any transaction.** GET the app root through the tunnel URL (expect the real app's HTML or status), and POST an empty/unsigned body to the webhook endpoint — it must return the handler's own rejection (e.g. `400 Invalid signature`), proving both routing and signature verification are live.
4. **Run the real flow and verify in the database.** Query the app's own tables after the event: webhook-log row (`signature_valid=1`, processed), order/subscription/entitlement rows created with matching timestamps. A delivery `200` in provider logs or app logs alone is not proof.
5. **Teardown decision.** A public tunnel exposes the local app to anyone with the URL. Tear it down when testing ends and note that the destination then points at a dead URL until the next share.

## Pitfalls

- **Quick-tunnel URLs churn every restart** — every new share is a full re-point cycle (step 2). Stable-URL providers (Hookdeck source URLs) avoid this; prefer them for repeated testing.
- **Cloudflare rate-limits quick-tunnel provisioning with a 429** right after killing/restarting tunnels — wait ~45 s and retry instead of concluding the tunnel is broken.
- **Background shells do not inherit the terminal's working directory** — always prefix tunnel commands with an explicit `cd <project-root> &&`, or ddev answers "could not find a project".
- **ISP DNS can lag a fresh hostname by minutes** while the tunnel is actually up: prove it with `curl --resolve <host>:443:<ip> https://<host>/` (resolve via the provider's own DNS, e.g. 1.1.1.1) rather than declaring the tunnel dead.
- **A shared ddev port answers for ANY Host header** (it binds the web container directly), so hostname/traefik routing is rarely the cause of tunnel failures — suspect app-level host trust (e.g. Laravel `TrustHosts`) and signature verification first. Updating `.ddev/config.yaml` hostnames needs a restart that can rebind the shared port and break the tunnel; swap the hostname while the old tunnel is still valid.
- **Provider redirects after payment go to the domain configured in the provider dashboard** (e.g. Paddle's default payment link), not the tunnel in use — if that domain isn't routable the buyer hits a 404 after paying while webhooks still deliver. Fix it in the provider's checkout configuration, not in app env. That setting has no public Paddle API endpoint (`GET /checkout-settings` 400s `invalid_url`) — dashboard-only, so it's an operator step in a scripted run.
- **Every checkout-session click creates a new transaction** — if a redirect lands on a 404 host, do NOT click the buy button again (you'll churn pending orders/transactions); reuse the already-issued `_ptxn`/transaction id by loading `/checkout?_ptxn=<txn>` on a routable origin. The abandoned transaction correctly stays `pending` in the DB.
- **Keep provider API keys out of command output**: load them with `export $(grep '^KEY=' .env)` and never echo them; a key printed to a chat/tool log should be treated as exposed.

## Automating hosted checkouts

Hosted/overlay checkouts (Paddle.js, Stripe Elements) render in a **cross-origin iframe** that page-context JS cannot read or drive and that the parent accessibility tree does not include. Use Playwright frame APIs: `page.frames().find(f => f.url().includes('<vendor>'))`, then `frame.fill`, `frame.selectOption`, and `frame.locator('#cardNumber').pressSequentially('4242 4242 4242 4242')` (pressSequentially is a Locator method, not a Frame method; card fields reformat as you type). Use the vendor's documented test card; treat a public sandbox test card as acceptable to automate, never a real card. The flow is multi-page (email/country → card → pay): poll `page.url()` for the app's `status=success` / `status=cancelled` redirect to detect completion.

## Related

- `paddle-sandbox-testing` (Command Code profile) — sandbox configuration, test-card table, webhook simulator.
- `playwright` — cross-origin iframe automation is in its guardrails.
