---
slice: 2
title: Poller + last-good cache
status: todo
---

# Slice 2 — Poller + last-good cache

## Goal
Stop fetching the upstream on every request. A background poller calls the provider on the
configured interval and stores the result in an in-memory last-good cache; `GET /api/flights`
serves the cached snapshot; the browser polls the backend (never the upstream).

## Acceptance criteria
- [ ] A `Poller` that calls the `FlightProvider` every `FLIGHTBOARD_POLL_INTERVAL_S` and stores the latest result in an in-memory cache.
- [ ] One immediate poll on startup so the board fills as soon as the first poll returns.
- [ ] `GET /api/flights` returns the cached snapshot — no live upstream call per request.
- [ ] The browser refreshes from `/api/flights` on an interval.
- [ ] Poller is decoupled and testable: provider and a clock/timer are injected, not hard-wired.

## Tests to write first
- poller stores the provider's result; the cache returns the last value.
- interval behaviour with fake timers (vitest): N ticks → N polls; cache updates each tick.

## Out of scope (this slice)
- Error / rate-limit resilience (Slice 3). Split-flap animation (Slice 4).

## Notes / context
- Use vitest fake timers for interval tests; inject a clock so tests don't wait real seconds.
- Keep the poller independent of the HTTP layer.
- One commit when green: `feat(slice-2): background poller + last-good cache`.
