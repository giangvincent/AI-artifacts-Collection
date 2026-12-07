## Decision

Locked orchestrator composition and repo integration touchpoints.

### Phase triggers (entry/exit)
- Intake → emits the shared envelope.
- Gate (P4) runs before any risky action and may recur; blocks on one-way-door approval.
- Build → emits candidate change + diff/commit-range + updated changed-surface pointer.
- Prove (P1+P2, owned by `/verify`) → emits scoped feature map + walkthrough evidence + proof record; no "done" without a proof record. Handoff to Judge is the proof bundle.
- Judge (P3) → consumes artifact bundle only (goal, acceptance criteria, diff/changed surface, proof record, feature map); emits verdict.
- Done when Prove passes, Judge passes, and no one-way-door gate is pending.
- Correct (P5) → on any failure/correction emits correction record + deterministic check/structural guard; returns to Prove (or Build if code changed).

### Skill boundaries
- `skills/verified-agent-loop/SKILL.md` (invoked `/verified-agent-loop`): orchestrator; model-invoked; owns the phase loop, envelope, and artifact bundle pointers; references P1-P5 and existing skills by name.
- `skills/verify/SKILL.md` (invoked `/verify`): standalone action skill (`disable-model-invocation: true`); owns the Prove phase and proof record; references P1-P2 and existing skills by name.
- Neither copies rule text from referenced skills; each adds one `Relationship` line per reference.

### Repo touchpoints
- Spec: `docs/specs/verified-agent-loop.md`.
- Skills: `skills/verified-agent-loop/SKILL.md`, `skills/verify/SKILL.md`.
- README, PORTABILITY, WORKFLOWS, GLOSSARY, and docs updated to reference the bundle and its invariants by name.
- Non-normative adapter notes (Command Code/Codex/Claude hook points) are deferred until the core contract is stable.

### Design-done / ready-to-implement criteria
- All P1-P5 contracts locked (proof record, feature map, judge, gate, correction).
- Orchestrator composition and phase loop locked.
- Spec and envelope paths defined.
- No open wayfinder tickets remain on the map.
- Implementation then proceeds with no unresolved design choices (handoff: /to-spec → /to-tickets → /implement).