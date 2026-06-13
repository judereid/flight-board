import type { BoundingBox } from "../domain/boundingBox.js";
import type { Flight } from "../domain/flight.js";
import type { FlightProvider } from "../providers/flightProvider.js";

/** Opaque handle returned by a Clock's setInterval. */
export type IntervalHandle = ReturnType<typeof setInterval>;

/**
 * The timer seam. Injected so the poller isn't hard-wired to global timers and
 * tests can drive it (vitest fake timers act on the global ones systemClock uses).
 */
export interface Clock {
  setInterval(fn: () => void, ms: number): IntervalHandle;
  clearInterval(handle: IntervalHandle): void;
}

export const systemClock: Clock = {
  setInterval: (fn, ms) => setInterval(fn, ms),
  clearInterval: (handle) => clearInterval(handle),
};

/** Read side of the cache the HTTP layer depends on. */
export interface FlightCache {
  /** The last good snapshot of flights ([] before the first poll completes). */
  getSnapshot(): Flight[];
}

export interface Poller extends FlightCache {
  /** Poll immediately, then on the configured interval. */
  start(): void;
  /** Stop the interval. */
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

/**
 * Background poller + last-good in-memory cache. Calls the provider for the box
 * on `start()` (immediately) and every `intervalMs`, keeping the latest result.
 * A failing poll is logged and leaves the last-good snapshot intact so it neither
 * crashes the process nor stops the interval; designed resilience is slice 3.
 */
export function createPoller({
  provider,
  box,
  intervalMs,
  clock,
}: PollerOptions): Poller {
  let snapshot: Flight[] = [];
  let handle: IntervalHandle | null = null;

  async function poll(): Promise<void> {
    try {
      snapshot = await provider.getFlights(box);
    } catch (err) {
      console.error("Poll failed; keeping last-good snapshot:", err);
    }
  }

  return {
    getSnapshot: () => snapshot,
    poll,
    start() {
      void poll();
      handle = clock.setInterval(() => void poll(), intervalMs);
    },
    stop() {
      if (handle !== null) {
        clock.clearInterval(handle);
        handle = null;
      }
    },
  };
}
