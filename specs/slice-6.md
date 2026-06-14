---
slice: 6
title: Post-review hardening (timeout, honesty, coverage)
status: done
---

# Slice 6 — Post-review hardening

## Goal
Action the five high-leverage fixes from the final review (`specs/final-review.md`): close the one
real resilience gap (no upstream timeout), correct two doc/honesty overstatements, and add the one
missing security-adjacent test. Small, surgical changes — no new features, no scope growth.

## Acceptance criteria
- [ ] **Upstream fetch has a timeout.** `OpenSkyProvider`'s `fetch` is given an `AbortSignal` so a
      hung connection can't stall the poller forever; a timed-out poll surfaces as a caught error
      and the poller reschedules (keeping last-good). The timeout is config-derived, not a new magic
      number (`src/config.ts` is still the single source of constants).
- [ ] **README no longer calls the bounding box a "radius" without qualification.** One sentence (or
      a rename) makes clear it's a rectangle derived from the radius — corners run to ~√2× the
      configured km. `FLIGHTBOARD_RADIUS_KM`'s description is consistent with that.
- [ ] **CLAUDE.md / README "filter/sort" claim matches reality.** `src/domain/` is described by what
      it actually holds (bounding-box + `Flight` type); filtering is the upstream box query and
      sorting lives in `web/src/board.ts`. No doc claims a domain `filter`/`sort` that doesn't exist.
- [ ] **Static-file path-traversal guard is covered by a test**, and the guard is tightened to
      compare against `WEB_DIST + path.sep` (not a bare `startsWith`).
- [ ] **The OpenSky test fixture uses geographically valid coordinates** (latitude within ±90;
      realistic NZ-ish lat/lon), so the sample doesn't read as "didn't look at the data."
- [ ] Gate green: `npm run typecheck && npm test && npm run lint`.

## Tests to write first
- **Timeout:** with a `fetchFn` that rejects with an `AbortError` (or never resolves and is aborted),
  `getFlights` rejects/propagates and the poller retains its last-good snapshot and keeps polling —
  assert via the existing poller/provider test seams (mocked `fetch`, fake timers). Watch it fail
  before adding the `AbortSignal`.
- **Path traversal:** `GET /../<something-outside-dist>` (and an encoded variant) → not 200; the
  response body never leaks a file outside `web/dist`. Exercises `serveStatic` in `src/api/server.ts`.
- **Fixture fix:** update the assertions in `src/providers/openSkyProvider.test.ts` to the corrected
  lat/lon; the mapping test stays meaningful (still trims callsign, maps nulls, drops unplaceable rows).

## Out of scope (this slice)
- The remaining "acceptable-with-a-defense" items from the review: User-Agent header, sort-by-
  altitude/proximity, an outer request-handler try/catch, honoring `Retry-After`, `icao24` row keys.
  These stay as Future Work in the README — do not pull them in.
- Any change to the architecture, the provider port, or the public `/api/flights` shape.
- Reworking the duplicated `Flight` type across the front/back boundary (note it, don't refactor).

## Notes / context
- Source of these fixes: the **Fix list** in `specs/final-review.md` (items 1–5), ordered there by
  impact-to-effort. Same order here.
- Timeout: prefer `AbortSignal.timeout(ms)` passed into `fetchFn(url, { signal })` in
  `src/providers/openSkyProvider.ts:66`. Derive the ms from config (e.g. a fraction of the poll
  interval, or a dedicated validated `FLIGHTBOARD_FETCH_TIMEOUT_S` added to `SPECS` in
  `src/config.ts`) — pick one and keep it the single source of constants. A timed-out fetch must
  hit the poller's existing `catch` and be retained as last-good (`src/poller/poller.ts:80`), not
  crash the process.
- Path guard: `src/api/server.ts:54` currently does `filePath.startsWith(WEB_DIST)`; compare against
  `WEB_DIST + sep` so a sibling like `web/dist-evil` can't satisfy the prefix.
- Honesty edits touch `README.md` (lines ~14, ~55, ~110) and `CLAUDE.md` (the `src/domain/`
  architecture bullet).
- Keep it TDD where there's logic (timeout, traversal). The doc/fixture edits are mechanical.
- One commit when green: `fix(slice-6): post-review hardening (fetch timeout, docs, traversal test)`.
