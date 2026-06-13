import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BoundingBox } from "../domain/boundingBox.js";
import type { Flight } from "../domain/flight.js";
import { RateLimitError } from "../providers/errors.js";
import type { FlightProvider } from "../providers/flightProvider.js";
import { createPoller, systemClock } from "./poller.js";

const box: BoundingBox = { lamin: -1, lomin: -1, lamax: 1, lomax: 1 };

function flight(callsign: string): Flight {
  return {
    callsign,
    originCountry: "Testland",
    lat: 0,
    lon: 0,
    altitudeM: 1000,
    speedMs: 200,
    headingDeg: 90,
  };
}

describe("Poller", () => {
  it("stores the provider's result with a lastUpdated timestamp", async () => {
    const flights = [flight("ANZ1"), flight("QFA2")];
    const provider: FlightProvider = { getFlights: async () => flights };

    const poller = createPoller({
      provider,
      box,
      intervalMs: 1000,
      clock: systemClock,
    });
    expect(poller.getSnapshot()).toEqual({ flights: [], lastUpdated: null });

    await poller.poll();
    const snap = poller.getSnapshot();
    expect(snap.flights).toEqual(flights);
    expect(typeof snap.lastUpdated).toBe("number");
  });

  it("treats an empty upstream result as a real empty board, not an error", async () => {
    const provider: FlightProvider = { getFlights: async () => [] };

    const poller = createPoller({
      provider,
      box,
      intervalMs: 1000,
      clock: systemClock,
    });
    await poller.poll();

    const snap = poller.getSnapshot();
    expect(snap.flights).toEqual([]);
    expect(snap.lastUpdated).not.toBeNull(); // a successful poll, just empty
  });

  describe("with fake timers", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
      vi.useRealTimers();
    });

    it("polls once immediately, then every interval", async () => {
      let calls = 0;
      const provider: FlightProvider = {
        getFlights: async () => {
          calls += 1;
          return [flight(`CALL${calls}`)];
        },
      };

      const poller = createPoller({
        provider,
        box,
        intervalMs: 1000,
        clock: systemClock,
      });
      poller.start();

      await vi.advanceTimersByTimeAsync(0); // flush the immediate startup poll
      expect(calls).toBe(1);

      await vi.advanceTimersByTimeAsync(1000);
      await vi.advanceTimersByTimeAsync(1000);
      expect(calls).toBe(3); // 1 immediate + 2 ticks
      expect(poller.getSnapshot().flights).toEqual([flight("CALL3")]);

      poller.stop();
    });

    it("retains the last-good snapshot when a poll throws, and keeps polling", async () => {
      let calls = 0;
      const provider: FlightProvider = {
        getFlights: async () => {
          calls += 1;
          if (calls === 1) return [flight("GOOD")];
          throw new Error("upstream boom");
        },
      };

      const poller = createPoller({
        provider,
        box,
        intervalMs: 1000,
        clock: systemClock,
      });
      poller.start();

      await vi.advanceTimersByTimeAsync(0); // poll 1 succeeds
      const afterGood = poller.getSnapshot();
      expect(afterGood.flights).toEqual([flight("GOOD")]);

      await vi.advanceTimersByTimeAsync(1000); // poll 2 throws
      const afterError = poller.getSnapshot();
      expect(afterError.flights).toEqual([flight("GOOD")]); // retained
      expect(afterError.lastUpdated).toBe(afterGood.lastUpdated); // not advanced
      expect(calls).toBe(2); // it kept polling despite the error

      poller.stop();
    });

    it("backs off after a 429 instead of re-polling at the normal interval", async () => {
      let calls = 0;
      const provider: FlightProvider = {
        getFlights: async () => {
          calls += 1;
          throw new RateLimitError("rate limited");
        },
      };

      const poller = createPoller({
        provider,
        box,
        intervalMs: 1000,
        clock: systemClock,
      });
      poller.start();

      await vi.advanceTimersByTimeAsync(0); // immediate poll -> 429
      expect(calls).toBe(1);

      await vi.advanceTimersByTimeAsync(1000); // normal interval -> NO re-poll (backed off)
      expect(calls).toBe(1);

      await vi.advanceTimersByTimeAsync(1000); // reaches the 2x backoff delay -> poll
      expect(calls).toBe(2);

      poller.stop();
    });

    it("stops polling after stop()", async () => {
      let calls = 0;
      const provider: FlightProvider = {
        getFlights: async () => {
          calls += 1;
          return [];
        },
      };

      const poller = createPoller({
        provider,
        box,
        intervalMs: 1000,
        clock: systemClock,
      });
      poller.start();
      await vi.advanceTimersByTimeAsync(0);
      poller.stop();

      await vi.advanceTimersByTimeAsync(5000);
      expect(calls).toBe(1); // only the immediate poll ran
    });
  });
});
