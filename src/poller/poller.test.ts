import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BoundingBox } from "../domain/boundingBox.js";
import type { Flight } from "../domain/flight.js";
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
  it("stores the provider's result; the cache returns the last value", async () => {
    const flights = [flight("ANZ1"), flight("QFA2")];
    const provider: FlightProvider = { getFlights: async () => flights };

    const poller = createPoller({
      provider,
      box,
      intervalMs: 1000,
      clock: systemClock,
    });
    expect(poller.getSnapshot()).toEqual([]); // empty before the first poll

    await poller.poll();
    expect(poller.getSnapshot()).toEqual(flights);
  });

  describe("on an interval", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
      vi.useRealTimers();
    });

    it("polls once immediately, then once per tick, updating the cache each time", async () => {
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
      expect(poller.getSnapshot()).toEqual([flight("CALL1")]);

      await vi.advanceTimersByTimeAsync(1000);
      await vi.advanceTimersByTimeAsync(1000);
      await vi.advanceTimersByTimeAsync(1000);

      expect(calls).toBe(4); // 1 immediate + 3 ticks
      expect(poller.getSnapshot()).toEqual([flight("CALL4")]);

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
