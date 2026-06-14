# Flight Board

A full-screen, airport-style **split-flap board** showing the aircraft currently overhead. A
Node/TypeScript backend polls a flight API on a schedule, caches the last good result, and serves a
browser display (meant to be projected on a wall). One process serves both the API and the built
frontend.

![The split-flap board in action](docs/board.png)

> _Screenshot placeholder — drop a capture in at `docs/board.png` (grab one from the running board, or from the standalone `flickerboard-preview.html`)._

## What it is

Point it at a location (lat/lon + radius) and it shows what's flying over, one row per flight.
The radius defines a **bounding box** — a rectangle, not a true circle — sent to the upstream API,
so its corners reach out to ~√2× the configured km:

```
FLIGHT     ALT   SPEED  HEADING  COUNTRY
ANZ123   10525    245       96   New Zealand
QFA45     8200    210      271   Australia
SIA286   11225    250      131   Singapore
```

Values **flip** like a mechanical flickerboard when they change, and the board updates in place —
no flashing, no layout jumps.

## Why it's shaped this way

The upstream — [OpenSky Network](https://opensky-network.org/)'s anonymous `states/all` endpoint —
is **rate-limited**. So the browser never calls it. Instead:

```
OpenSky  ──poll every N s──▶  Poller ──▶ last-good cache
                                              │
                              GET /api/flights│  (cached snapshot, no upstream call per request)
                                              ▼
                                          Browser ──poll──▶ split-flap board
```

- A single backend **poller** fetches on an interval and stores the result in an in-memory
  **last-good cache**. The browser only ever hits our own `/api/flights`.
- The fetch is hidden behind a **`FlightProvider` port**, so the upstream is swappable and mockable.
- It's **resilient**: on an upstream error the cache keeps serving the last good snapshot; on a
  rate-limit (HTTP 429) it backs off exponentially instead of hammering; a hung connection is
  aborted by a fetch timeout so it can't stall the poller; an empty response is a genuine "no
  flights overhead", not an error. The board never crashes, and the API never 500s because of the
  upstream.
- The snapshot carries a `lastUpdated` timestamp so the display can show **staleness**.

## Architecture

One process, layered so the logic is pure and testable and the upstream is isolated:

| Path | Responsibility |
| --- | --- |
| `src/config.ts` | Typed, validated config from env — the single source of constants. Fails fast on bad input. |
| `src/domain/` | Pure functions + types: `Flight`, bounding-box from (lat, lon, radius). |
| `src/providers/` | `FlightProvider` port + `OpenSkyProvider`; explicit upstream error types (`RateLimitError`, `UpstreamError`). |
| `src/poller/` | Scheduled poll, last-good in-memory cache, exponential backoff. Clock injected for testability. |
| `src/api/` | `GET /api/flights` serves the cached snapshot; also serves the built frontend. |
| `web/` | Vite + TS split-flap board; `board.ts` holds the pure flip/diff logic, `main.ts` the DOM. |

`GET /api/flights` returns:

```json
{
  "flights": [
    { "callsign": "ANZ123", "originCountry": "New Zealand",
      "lat": -41.3, "lon": 174.8, "altitudeM": 10525, "speedMs": 245, "headingDeg": 96 }
  ],
  "lastUpdated": "2026-06-13T22:00:00.000Z"
}
```

## Run it

Requires **Node 22+**.

```bash
cp .env.example .env      # then edit it — set your coordinates
npm install
npm run dev               # builds the frontend, then serves API + board
```

Open `http://localhost:8080` (or whatever `PORT` you set). With a fresh, empty cache — or no
aircraft overhead — you'll see `NO FLIGHTS`; it fills in on the first successful poll.

A devcontainer is included (`.devcontainer/`): "Reopen in Container" gives you Node + the toolchain
preconfigured.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Build the frontend and run the server (API + board). |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm test` | Run the Vitest suite. |
| `npm run lint` | `biome check` (lint + format). |
| `npm run build` | Build the frontend (`web/dist`). |

`typecheck` + `test` + `lint` are the verification gate — all three must pass before a change is done.

## Configuration

All config comes from the environment (via `.env`, which is gitignored; `.env.example` is the
template). Missing or invalid values fail fast with a clear error.

| Variable | Meaning | Default |
| --- | --- | --- |
| `FLIGHTBOARD_LAT` | Latitude of the board's "overhead" centre. | `-41.2865` (Wellington, NZ) |
| `FLIGHTBOARD_LON` | Longitude of the centre. | `174.7762` |
| `FLIGHTBOARD_RADIUS_KM` | Size of the "overhead" area, as a radius in km. Realized as a bounding box, so corners reach ~√2× this. | `15` |
| `FLIGHTBOARD_POLL_INTERVAL_S` | How often the backend polls the upstream (seconds; keep ≥ 10 to respect rate limits). | `15` |
| `FLIGHTBOARD_FETCH_TIMEOUT_S` | Abort an upstream fetch after this many seconds so a hung connection can't stall the poller. | `10` |
| `PORT` | Port the server listens on. | `8080` |

## Non-goals (chosen scope)

Kept deliberately small so it stays a sharp, legible demo:

- No flight history, no map view.
- No auth, no database.
- No mobile/responsive layout — it's built for one big wall display.
- A single configured location at a time.

## Future work

Tempting extensions noted along the way, intentionally left out of scope:

- Stable row identity via `icao24` (today rows key on callsign, which is fine but not bulletproof).
- Honor OpenSky's `Retry-After` header on 429 rather than a fixed exponential backoff.
- Authenticated OpenSky access for higher rate limits.
- Richer staleness treatment on the board itself (currently a small status line).
- Multiple locations / a rotating set of boards.

## How it was built

Built slice by slice through a spec → plan → TDD → review loop; each slice is one commit, and the
`git log` reads that way. See `specs/` for the slice specs and `specs/backlog.md` for the macro plan.

## Data source

Flight data from the [OpenSky Network](https://opensky-network.org/). Please respect their terms of
use and rate limits.
