---
slice: 3
title: Upstream resilience
status: todo
---

# Slice 3 — Upstream resilience

## Goal
Handle the upstream being empty, erroring, or rate-limited without ever crashing the board:
serve the last-good snapshot, and make staleness observable.

## Acceptance criteria
- [ ] Provider/poller errors are caught; the cache retains the last good snapshot; `GET /api/flights` never 500s because of the upstream.
- [ ] Distinct states are handled: never-polled-yet (empty board), upstream error (serve last-good), rate-limited / 429 (back off, don't hammer).
- [ ] The cached snapshot carries a `lastUpdated` timestamp so the UI can show staleness.
- [ ] Empty upstream response → `[]` (a real "no flights overhead", not an error).

## Tests to write first
- provider throws → cache retains the previous snapshot; endpoint still 200s.
- 429 → backoff path taken (no immediate re-poll).
- empty response → `[]`.

## Out of scope (this slice)
- Split-flap animation (Slice 4). UI styling of the staleness indicator beyond exposing the field.

## Notes / context
- Model the upstream failure modes explicitly; test with mocked `fetch` returning 429 / 500 / network error.
- One commit when green: `feat(slice-3): resilient polling (last-good, backoff)`.
