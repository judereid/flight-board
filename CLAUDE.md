# Flight Board

Full-screen split-flap "flickerboard" showing aircraft currently overhead. A Node/TS backend
polls a flight API on a schedule, caches the last good result, and serves a browser display
(projected on a wall). One process serves both the API and the built frontend.

## Stack & commands
- Node + TypeScript (strict). Tests: Vitest. Lint/format: Biome. Dev runner: tsx. Frontend: Vite.
- `npm run dev` — run the server (serves API + frontend)
- `npm run typecheck` — `tsc --noEmit`
- `npm test` — `vitest run`
- `npm run lint` — `biome check`
- typecheck + test + lint are the verification gate. They must pass before any task is finished.

## How we work here (the loop)
- ONE task per session. Work only the spec you're handed from `specs/`. Don't read or pull in other slices.
- Plan first (plan mode). Wait for human approval before writing code. Skip the plan only if the diff is one sentence.
- TDD where there's logic: write the failing test first, watch it fail for the right reason, then the code.
- Don't add scope. Follow existing patterns. If the spec is ambiguous or you're stuck, STOP and ask — don't guess.
- One slice = one commit; the message references the spec file.

## Architecture (keep this shape)
- `src/config.ts` — typed, validated config from env (lat, lon, radius_km, poll_interval_s, fetch_timeout_s, port). The single source of constants; no magic numbers elsewhere.
- `src/domain/` — pure functions + types: the `Flight` model and the bounding-box from (lat, lon, radius). Filtering is the upstream box query; sorting lives in `web/src/board.ts`. Most tests live here.
- `src/providers/` — `FlightProvider` interface (port) + `OpenSkyProvider`. The upstream is swappable; mock the port in tests.
- `src/poller/` — scheduled poll + last-good in-memory cache. The browser never calls the upstream directly.
- `src/api/` — `GET /api/flights` returns normalized current flights; also serves the built frontend.
- `web/` — Vite + TS flickerboard; polls `/api/flights`.

## Constraints
- NEVER call the upstream flight API from the browser — only the backend poller does (it is rate-limited).
- Never commit secrets. Config comes from env / `.env` (gitignored); `.env.example` is the template.
- No database, no auth, no extra framework beyond the above. Non-goals live in the README.

## Pointers
- Task specs: `specs/` (`backlog.md` = the slice list; one slice per session).
- Skills: `.claude/skills/` (`plan-task`, `tdd-implement`, `review-diff`).
