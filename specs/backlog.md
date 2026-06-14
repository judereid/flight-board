# Slice backlog (macro plan)

Thin on purpose — the "what slices and in what order," not a detailed build plan. Detailed
planning happens per-slice in a fresh session (plan-task), then is discarded with the context.

**Demo proof = Slice 0 + Slice 1 through the full loop, visible in git history.** 2–5 fill it out.

- [x] **Slice 0 — walking skeleton** (`slice-0.md`): tooling + typed config + stub `/api/flights` → `[]` + `NO FLIGHTS` screen.
- [x] **Slice 1 — tracer bullet** (`slice-1.md`): OpenSky provider behind a port → normalize → real flights rendered as rows.
- [x] **Slice 2 — poller + cache**: scheduled poll on an interval; last-good in-memory cache; browser polls the backend only.
- [x] **Slice 3 — resilience**: handle empty / error / rate-limited upstream — serve last-good, never crash; tests per failure mode.
- [x] **Slice 4 — flickerboard**: split-flap rendering, full-screen, updates without flash or layout jump.
- [x] **Slice 5 — polish**: README (what / why / non-goals / run) + final review pass.
- [x] **Slice 6 — post-review hardening** (`slice-6.md`): fetch timeout, doc/honesty fixes, path-traversal test — the fix list from `final-review.md`.

## Non-goals (state in README so scope reads as chosen)
No history, no map, no auth, no DB, no mobile layout, single configured location.
