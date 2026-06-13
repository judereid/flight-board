---
name: plan-task
description: Start a task from a spec in specs/. Use at the beginning of every coding session to explore and produce a plan for human approval before writing any code.
---

# plan-task

Use this when starting work on a single spec from `specs/`. One spec per session.

1. Read the spec you've been given, and only the files it references or obviously needs. Do NOT
   read other slices' specs or unrelated code — keep context minimal.
2. If anything in the spec is ambiguous or under-specified, ask before planning. Don't guess.
3. Produce a short plan:
   - The acceptance criteria, restated in your own words.
   - The files you'll add or change, and why.
   - The test(s) you'll write first (TDD).
   - What you are explicitly NOT doing (out of scope for this slice).
4. STOP and present the plan. Do not write code until the human approves or adjusts it.

Skip the plan only if the change is genuinely describable in one sentence.
