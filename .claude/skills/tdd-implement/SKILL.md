---
name: tdd-implement
description: Implement an approved task spec test-first. Use after a plan is approved to write the failing test, then the code, keeping scope tight and running the gate.
---

# tdd-implement

Use after the plan for a spec has been approved.

1. Write the failing test(s) for the acceptance criteria first. Run them; confirm they fail for
   the right reason.
2. Implement the smallest code that makes them pass. Follow existing patterns and the
   architecture in CLAUDE.md.
3. Refactor only what this slice touches. Don't rework unrelated code.
4. Run the gate: `npm run typecheck && npm test && npm run lint`. All three must pass.
5. Do NOT expand scope. If you discover extra work, note it for a future slice — don't do it now.
6. When green, STOP and hand to review. Do not commit until the diff has been reviewed.
