## Decision

Locked the Safety Gatekeeping (P4) contract.

### Classification rule
- Default reversible: an action proceeds without a gate unless it matches the one-way-door taxonomy or has no practical undo/rollback. Classification is stated on the gate card.

### Default one-way-door taxonomy
- Destructive data ops (delete/drop/truncate).
- History rewrites (force-push, rebase of shared branches).
- External/public actions (publish, send message/email, post).
- Money movement (pay/charge/refund).
- Secrets/credentials (create/rotate/revoke credentials, tokens, keys).
- Production mutations (deploy to prod, config changes in prod, data migrations on prod).
- Extensible by domain; additions are documented per effort.

### Gate card
- Stored as a separate `gate-card.md` per gate, pointed from the envelope's Artifact bundle and reflected in Gate status.
- Required fields:
  - Action: what will be done.
  - Blast radius: what could be affected.
  - Rollback/undo: how to revert (or "none").
  - Approval state: `pending` | `approved` | `rejected`.
- Optional: alternatives considered, owner, notes.

### Approval flow
- A one-way-door gate starts `pending` and blocks execution until `approved`. `rejected` stops the action. Reversible actions do not create a gate card.

### Composition
- P4 cites `principle-never-block-on-the-human` by name as the baseline: reversible actions proceed without blocking on a human; one-way doors block on approval. No copied rules.
- Portable policy owns classification, gate card, and approval flow. Host-specific runtime hard-block implementations (hooks/mods/tooling) remain out of scope and are treated as adapters that implement this policy.

### Done impact
- Done requires no open one-way-door gate pending approval. A `pending` or `rejected` gate blocks Done with a named blocker pointer.