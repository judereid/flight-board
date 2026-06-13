---
slice: 5
title: Polish + README
status: todo
---

# Slice 5 — Polish + README

## Goal
Make it presentable to a hiring reviewer and to a prospect: a clear README and a final
whole-repo review pass.

## Acceptance criteria
- [ ] README: what it is, why the architecture is shaped this way (rate-limited upstream → server-side poll+cache), the non-goals (so scope reads as *chosen*), and how to run it.
- [ ] Config is documented (the `.env` values and what they do).
- [ ] A screenshot or short clip of the board in the README.
- [ ] Final review pass over the whole repo; gate green; git history reads cleanly as spec → plan → TDD → review per slice.

## Tests to write first
- none new — this slice is documentation + review. Don't add features.

## Out of scope (this slice)
- Any new functionality. If something's tempting, note it as future work in the README.

## Notes / context
- This is the slice that turns a working demo into something you'd hand a stranger.
- One commit when green: `docs(slice-5): README + final polish`.
