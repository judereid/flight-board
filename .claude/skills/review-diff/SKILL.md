---
name: review-diff
description: Self-review the current diff against the spec before human review. Use when a slice is implemented and the gate is green, to summarize changes and flag risks.
---

# review-diff

Use when a slice is green and ready for human review. You are prepping the human, not approving
your own work.

1. `git diff` the change. Summarize what changed, file by file, one sentence each.
2. Check against the spec's acceptance criteria — tick each, or flag what's unmet.
3. Flag the risk-sensitive parts for closer human attention: core logic, error handling,
   secrets/security, architecture, anything touching the upstream API contract.
4. List what is explicitly NOT covered (deferred to later slices).
5. Propose the commit message (it must reference the spec file). Wait for human approval before
   committing.
