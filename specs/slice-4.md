---
slice: 4
title: Split-flap flickerboard
status: todo
---

# Slice 4 — Split-flap flickerboard

## Goal
Make it look the part: a full-screen airport split-flap board, one row per flight, that updates
without flashing or jumping.

## Acceptance criteria
- [ ] Full-screen board; one row per flight; columns FLIGHT / ALT / SPEED / HEADING / COUNTRY.
- [ ] Split-flap animation when a value changes; rows don't reflow/jump jarringly on refresh.
- [ ] Empty state renders `NO FLIGHTS` in the same board style.
- [ ] Refreshes from `/api/flights` on the configured cadence; shows staleness if the data is old (from Slice 3's `lastUpdated`).

## Tests to write first
- the DOM-update / diff logic that decides which cells flip — keep it a small pure function and unit-test it.
- (Visual polish itself is verified by eye on the projector — that's the honest signal here.)

## Out of scope (this slice)
- README / final polish (Slice 5).

## Notes / context
- Isolate the flip/update logic from the rendering so it's testable; the animation is CSS.
- This slice leans visual — manual check is the main signal, so keep the testable logic small and explicit.
- One commit when green: `feat(slice-4): split-flap flickerboard display`.
