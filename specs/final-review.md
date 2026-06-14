---
slice: final-review
title: Full app + architecture review (for job submission)
status: todo
---

# Final Review — full app + architecture (for job submission)

## Context
All slices (0–5) are complete. This app is being submitted as a code sample with a job
application, and I need to be able to explain — honestly and confidently — why I'm proud of it.
This task is NOT a build. It produces a reviewer-grade assessment plus the talking points behind
the engineering decisions, so I can (a) fix the highest-leverage gaps before I submit, and (b)
defend the design in an interview.

**Be a tough, fair senior reviewer — not a cheerleader.** AI skews toward sycophancy; resist it.
If something is weak, over-engineered, under-tested, or unclear, say so plainly with `file:line`.
A flattering review is worthless here — I need to hear what a real reviewer will see *before* they
do.

## How to work
- Fresh session. This is a whole-app review, so reading broadly across the codebase is correct —
  the usual "minimal context" rule does not apply to a review.
- Read the code, tests, config, README, and the **git history**.
- Do NOT change code in this task. Review and report. If you propose fixes, I approve the list first.

## Review dimensions
1. **Architecture** — module boundaries (domain / providers / poller / api / web), and whether the
   `FlightProvider` port earns its place or is ceremony. Config handling. Separation of concerns.
   Explicitly hunt for OVER-engineering — flag any abstraction that exists for its own sake.
2. **TypeScript quality** — strictness, type safety (any `any`? unsafe casts?), idiom, naming,
   error handling, null/edge handling.
3. **Tests** — are the RIGHT things tested (bounding-box math, provider mapping incl. null/edge
   fields, the resilience/failure modes, the cache)? Meaningful tests vs coverage-theatre? Any
   critical untested path?
4. **Resilience & the core design story** — rate-limited upstream → server-side poll + last-good
   cache → never crash. Does the code actually deliver that? Edge cases (cold start, all-error)?
5. **Correctness** — bugs, poller-vs-request races, wrong OpenSky field mapping, unit/format issues
   (m/s, metres, heading degrees), staleness handling.
6. **Presentation** — README (what / why / non-goals / how to run); does scope read as *chosen*?
   Does git history tell a clean spec → plan → TDD → review story? Commit hygiene.
7. **Security / hygiene** — secrets, dependency surface, anything embarrassing in a public sample.

## Deliverables (report, in this order)
1. **Verdict** — would this sample help or hurt a mid/senior application? One honest paragraph.
2. **Strengths** — the genuinely good decisions, each with WHY it shows engineering judgment.
   (These seed my "why I'm proud of it" points — include only ones that are real.)
3. **Weaknesses / risks** — prioritised: must-fix-before-submit / nice-to-fix / acceptable-with-a-
   defense. Specific, `file:line`.
4. **Fix list** — concrete, small, high-leverage changes to do before submission, ordered by
   impact-to-effort. Don't pad it.
5. **"Why I'm proud of it" brief** — 4–6 crisp talking points for an interview, each tying a
   decision to the trade-off/judgment behind it (why the provider port, why scope was cut, why
   poll+cache, why TDD). Grounded ONLY in what the review confirms.
6. **Likely reviewer questions** — the 5–8 questions a sharp reviewer will probably ask, each with
   a suggested honest answer (including trade-offs and "what I'd do with more time").

## Rules
- Honest over kind. No flattery. If it's mediocre, say so and say why.
- Never invent a strength. Every "proud of it" point must trace to real code.
- Don't rewrite code in this task — assess and list; I decide what to action.
- Keep it scannable: bullets and `file:line`, not essays.
