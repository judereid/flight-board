import type { BoundingBox } from "../domain/boundingBox.js";
import type { Flight } from "../domain/flight.js";
import { RateLimitError } from "../providers/errors.js";
import type { FlightProvider } from "../providers/flightProvider.js";

/** Opaque handle returned by a Clock's setTimeout. */
export type TimerHandle = ReturnType<typeof setTimeout>;

/**
 * The timer + time-source seam. Injected so the poller isn't hard-wired to the
 * globals and tests can drive it (vitest fake timers act on the global ones
 * systemClock uses, including Date.now()).
 */
export interface Clock {
  setTimeout(fn: () => void, ms: number): TimerHandle;
  clearTimeout(handle: TimerHandle): void;
  now(): number;
}

export const systemClock: Clock = {
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (handle) => clearTimeout(handle),
  now: () => Date.now(),
};

/** A point-in-time cache value: the last-good flights and when they were fetched. */
export interface Snapshot {
  flights: Flight[];
  /** Epoch ms of the last successful poll; null before the first one. */
  lastUpdated: number | null;
}

/** Read side of the cache the HTTP layer depends on. */
export interface FlightCache {
  getSnapshot(): Snapshot;
}

export interface Poller extends FlightCache {
  /** Poll immediately, then reschedule on the configured interval (or backoff). */
  start(): void;
  /** Stop the scheduling loop. */
  stop(): void;
  /** Run a single poll now and update the cache. Exposed for deterministic tests. */
  poll(): Promise<void>;
}

export interface PollerOptions {
  provider: FlightProvider;
  box: BoundingBox;
  intervalMs: number;
  clock: Clock;
}

/** Cap on exponential backoff so a long rate-limit doesn't push the next poll out forever. */
const MAX_BACKOFF_MS = 5 * 60 * 1000;

/**
 * Background poller + last-good in-memory cache. Calls the provider for the box
 * on `start()` (immediately) then reschedules itself. It never crashes the board:
 * a failing poll keeps the last-good snapshot, and on a rate limit (429) it backs
 * off exponentially instead of hammering the upstream. The snapshot's lastUpdated
 * lets the UI show staleness.
 */
export function createPoller({
  provider,
  box,
  intervalMs,
  clock,
}: PollerOptions): Poller {
  let snapshot: Snapshot = { flights: [], lastUpdated: null };
  let handle: TimerHandle | null = null;
  let running = false;
  let consecutiveRateLimits = 0;

  async function poll(): Promise<void> {
    try {
      const flights = await provider.getFlights(box);
      snapshot = { flights, lastUpdated: clock.now() };
      consecutiveRateLimits = 0;
    } catch (err) {
      if (err instanceof RateLimitError) {
        consecutiveRateLimits += 1;
        console.warn(
          `Upstream rate limited; backing off (x${consecutiveRateLimits}).`,
        );
      } else {
        console.error("Poll failed; keeping last-good snapshot:", err);
      }
      // Either way the last-good snapshot (and its lastUpdated) is retained.
    }
  }

  function nextDelayMs(): number {
    if (consecutiveRateLimits === 0) return intervalMs;
    return Math.min(intervalMs * 2 ** consecutiveRateLimits, MAX_BACKOFF_MS);
  }

  function scheduleNext(): void {
    if (!running) return;
    handle = clock.setTimeout(() => void run(), nextDelayMs());
  }

  async function run(): Promise<void> {
    await poll();
    scheduleNext();
  }

  return {
    getSnapshot: () => snapshot,
    poll,
    start() {
      if (running) return;
      running = true;
      void run();
    },
    stop() {
      running = false;
      if (handle !== null) {
        clock.clearTimeout(handle);
        handle = null;
      }
    },
  };
}
