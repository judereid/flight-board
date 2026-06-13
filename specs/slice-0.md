---
slice: 0
title: Walking skeleton
status: todo
---

# Slice 0 — Walking skeleton

## Goal
Stand the project up so the whole pipe runs end-to-end empty: typed config, a backend that serves
`GET /api/flights` returning `[]`, and a browser screen showing `NO FLIGHTS`. No real data yet.

## Acceptance criteria
- [ ] Tooling works and passes: `npm run typecheck`, `npm test`, `npm run lint` (Vitest, Biome, tsc per CLAUDE.md).
- [ ] `src/config.ts` loads + validates env: `FLIGHTBOARD_LAT`, `FLIGHTBOARD_LON`, `FLIGHTBOARD_RADIUS_KM`, `FLIGHTBOARD_POLL_INTERVAL_S`, `PORT`. Missing/invalid values fail fast with a clear error.
- [ ] `GET /api/flights` returns `200`, JSON content-type, body `[]`.
- [ ] `npm run dev` serves the API and a single full-screen page rendering `NO FLIGHTS`.
- [ ] Opening the page in a browser shows `NO FLIGHTS` full-screen.

## Tests to write first
- config: a valid env parses into the typed config; a missing/invalid value throws a clear error.
- api: `GET /api/flights` returns `200` and `[]`.

## Out of scope (this slice)
- Any real flight data, OpenSky, polling, caching, the split-flap animation. All later slices.

## Notes / context
- Stack per CLAUDE.md: Node + TS (strict), Vitest, Biome, tsx, Vite for `web/`.
- Config is the single source of constants — no magic numbers elsewhere.
- One commit when green: `feat(slice-0): walking skeleton`.
