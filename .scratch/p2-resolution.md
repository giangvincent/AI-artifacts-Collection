## Decision

Locked the User-Centric Simulation (P2) contract.

### Storage and scope
- The feature map lives as a separate `feature-map.md` artifact, pointed from the envelope's Artifact bundle (pointer-friendly; no pasted blobs). Walkthrough evidence is pointers (screenshots/video/state values), not inlined.
- Scope rule: start from the envelope's declared Changed surface, then expand to every user-facing surface/flow it touches. Non-user-facing changes record a "no user-facing surface changed" attestation instead of an empty map. Nothing user-facing is dropped.

### When a full feature map is required
- Required when any user-facing surface changes. Otherwise the attestation above. Pure refactors/internal changes do not need a full map.

### Minimum end-user walkthrough evidence
- Always one happy-path walkthrough through the real UI/end-user surface.
- Add at least one failure/edge-path walkthrough when the changed surface has error or boundary states.
- Evidence is pointers (screenshot/video/state value), captured twice where feasible (aligns with `principle-prove-it-works`).

### Feature-map schema (per surface/flow)
```
### <surface/flow name>
- Entry points: <how a user gets there>
- Elements/actions: <controls and what they do>
- States: <default, loading, empty, error, ...>
- Happy path: <steps + expected outcome>
- Failure/edge paths: <steps + expected outcome> (when applicable)
- Evidence: <pointers to walkthrough proof>
```

### Composition
- P2 owns the feature-map schema and walkthrough evidence. P1 proof-record entries cite walkthrough evidence pointers; the proof record is the pass/fail gate, the feature map is the scoped-surface view.
- `show-me-your-work` rows may point at feature-map sections as evidence pointers.
- Reference `principle-prove-it-works` (real-artifact standard) and `show-me-your-work` (trail convention) by name; do not copy rule text. P2 owns only the feature-map schema and glue.

### Done impact
- Done requires a feature map (or the no-user-facing-surface attestation) plus walkthrough evidence pointers for every changed user-facing surface. Missing map/evidence blocks Done with a named blocker pointer.