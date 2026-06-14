import type { BoundingBox } from "../domain/boundingBox.js";
import type { Flight } from "../domain/flight.js";
import { RateLimitError, UpstreamError } from "./errors.js";
import type { FlightProvider } from "./flightProvider.js";

/** OpenSky returns 429 when the anonymous rate limit is exceeded. */
const HTTP_TOO_MANY_REQUESTS = 429;

const STATES_URL = "https://opensky-network.org/api/states/all";

/** OpenSky `states/all` shape: an index-based array per aircraft, fields nullable. */
type StateVector = Array<string | number | boolean | null>;
interface StatesResponse {
  time: number;
  states: StateVector[] | null;
}

// Index map within a state vector (see OpenSky docs / slice-1 notes).
const CALLSIGN = 1;
const ORIGIN_COUNTRY = 2;
const LON = 5;
const LAT = 6;
const BARO_ALTITUDE = 7;
const VELOCITY = 9;
const TRUE_TRACK = 10;

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" ? value : null;
}

function toFlight(state: StateVector): Flight | null {
  const lat = numberOrNull(state[LAT]);
  const lon = numberOrNull(state[LON]);
  // No position means we can't place it on the board — drop it.
  if (lat === null || lon === null) return null;

  const callsign = state[CALLSIGN];
  const originCountry = state[ORIGIN_COUNTRY];
  return {
    callsign: typeof callsign === "string" ? callsign.trim() : "",
    originCountry: typeof originCountry === "string" ? originCountry : "",
    lat,
    lon,
    altitudeM: numberOrNull(state[BARO_ALTITUDE]),
    speedMs: numberOrNull(state[VELOCITY]),
    headingDeg: numberOrNull(state[TRUE_TRACK]),
  };
}

/**
 * FlightProvider backed by OpenSky's anonymous `states/all` endpoint. `fetchFn`
 * is injectable so tests pass a fake — no live network in tests. (Anonymous
 * access is rate-limited; server-side polling/cache comes in slice 2.)
 *
 * `timeoutMs` (config-derived, from `FLIGHTBOARD_FETCH_TIMEOUT_S`) aborts a hung
 * request so it can't stall the poller forever — a timed-out fetch rejects with
 * an AbortError, which the poller catches and retains last-good. Omitting it
 * (the default) means no timeout; production always supplies one.
 */
export function createOpenSkyProvider(
  fetchFn: typeof fetch = fetch,
  timeoutMs?: number,
): FlightProvider {
  return {
    async getFlights(box: BoundingBox): Promise<Flight[]> {
      const url = new URL(STATES_URL);
      url.searchParams.set("lamin", String(box.lamin));
      url.searchParams.set("lomin", String(box.lomin));
      url.searchParams.set("lamax", String(box.lamax));
      url.searchParams.set("lomax", String(box.lomax));

      const res = await fetchFn(
        url,
        timeoutMs === undefined
          ? undefined
          : { signal: AbortSignal.timeout(timeoutMs) },
      );
      if (!res.ok) {
        if (res.status === HTTP_TOO_MANY_REQUESTS) {
          throw new RateLimitError();
        }
        throw new UpstreamError(
          `OpenSky request failed: ${res.status} ${res.statusText}`,
          res.status,
        );
      }
      const body = (await res.json()) as StatesResponse;
      if (!body.states) return [];
      return body.states.map(toFlight).filter((f): f is Flight => f !== null);
    },
  };
}
