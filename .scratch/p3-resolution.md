## Decision

Locked the Adversarial Grading (P3) contract.

### Judge input artifact bundle
- Exactly: Goal, Acceptance criteria, diff/changed surface, proof record (P1), feature map (P2). Pointer-friendly (paths/SHAs), no pasted blobs.
- Hard exclusion of builder context: no builder rationale, design notes, chat history, or implementation commentary may reach the judge. Enforced by the orchestrator handoff; the judge prompt states the exclusion.

### Isolation rule
- Preferred: fresh isolated session/subagent that receives only the artifact bundle.
- Fallback when a fresh session is unavailable: same-session judge, verdict explicitly labeled `non-isolated`, must state what builder context it may have seen and limit claims accordingly; still judges on the bundle only.

### Verdict and findings
- Verdict: `pass` or `fail`.
- Findings: each with severity `blocker`, `major`, or `minor`, plus a description and an evidence pointer (to diff/proof/feature-map).
- Verdict is `pass` only if there are no `blocker` or `major` findings.

### Verdict storage
- Separate `judge-verdict.md` artifact (or equivalent), pointed from the envelope's Artifact bundle. Pointer-friendly.

### Composition
- P3 owns only the verdict schema and isolation rule. It consumes P1 proof record and P2 feature map by pointer and cites `principle-prove-it-works` for the proof standard by name (no copied rules). Existing skills keep their own rules.

### Done impact
- Done requires a judge verdict of `pass` with no blocker/major findings. A `fail` or `non-isolated` verdict that surfaces blocker/major findings blocks Done with a named blocker pointer.