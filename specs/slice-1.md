---
slice: 1
title: Tracer bullet — real flights overhead
status: todo
---

# Slice 1 — Tracer bullet: real flights overhead

## Goal
Cut one thin slice through every layer: fetch real aircraft over the configured location from
OpenSky, normalize them, return them from `GET /api/flights`, and render them as plain rows in the
browser. No caching / polling / animation yet — one real end-to-end pass.

## Acceptance criteria
- [ ] `src/domain/boundingBox.ts`: pure `(lat, lon, radiusKm) -> { lamin, lomin, lamax, lomax }`. Unit-tested with a known case.
- [ ] `FlightProvider` interface (port) in `src/providers/`, one method: get current flights for a bounding box.
- [ ] `OpenSkyProvider` implements it against `GET https://opensky-network.org/api/states/all?lamin=&lomin=&lamax=&lomax=`, mapping each state vector to the domain `Flight` model (callsign, altitude_m, speed_ms, heading_deg, origin_country, lat, lon). Unit-tested with a recorded sample response (mock `fetch`) — no live network in tests.
- [ ] `GET /api/flights` calls the provider for the configured box and returns the normalized flights.
- [ ] Browser fetches `/api/flights` and renders one row per flight (columns: FLIGHT / ALT / SPEED / HEADING / COUNTRY); `NO FLIGHTS` when empty.

## Tests to write first
- boundingBox: known `(lat, lon, radius)` → expected box (allow rounding).
- `OpenSkyProvider` mapping: a sample `states/all` JSON → expected `Flight[]`, including null/edge fields handled.

## Out of scope (this slice)
- Polling on an interval, caching / last-good, error / rate-limit resilience, split-flap animation. (Slices 2–4.)
- Do NOT call OpenSky from the browser — only the provider (backend) does.

## Notes / context
- OpenSky `/states/all` returns `{ time, states: [ [icao24, callsign, origin_country, time_position, last_contact, longitude, latitude, baro_altitude, on_ground, velocity, true_track, vertical_rate, ...], ... ] }`. It's an index-based array and fields can be null — map defensively. Key indices: 1=callsign, 2=origin_country, 5=lon, 6=lat, 7=baro_altitude(m), 9=velocity(m/s), 10=true_track(heading°).
- Keep the provider behind the port so it's swappable and mockable.
- Anonymous OpenSky access is rate-limited — that's WHY Slice 2 adds server-side polling + cache. This slice may fetch on each request; that's fine for now.
- One commit when green: `feat(slice-1): real flights overhead (tracer bullet)`.
