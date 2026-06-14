import { describe, expect, it } from "vitest";
import type { BoundingBox } from "../domain/boundingBox.js";
import { RateLimitError, UpstreamError } from "./errors.js";
import { createOpenSkyProvider } from "./openSkyProvider.js";

const box: BoundingBox = {
  lamin: -41.5,
  lomin: 174.5,
  lamax: -41.1,
  lomax: 175.0,
};

// Trimmed sample shaped like OpenSky GET /states/all. Index map:
// 0 icao24, 1 callsign, 2 origin_country, 5 lon, 6 lat, 7 baro_altitude,
// 9 velocity, 10 true_track. Fields may be null.
const sample = {
  time: 1700000000,
  states: [
    [
      "abc123",
      "ANZ123  ",
      "New Zealand",
      1,
      1,
      174.8,
      -41.3,
      3200.5,
      false,
      220.4,
      95.2,
      0,
    ],
    // null callsign / altitude / velocity / heading — kept, mapped to null/"".
    [
      "def456",
      null,
      "Australia",
      1,
      1,
      174.9,
      -41.2,
      null,
      false,
      null,
      null,
      0,
    ],
    // null lat/lon — cannot be placed, must be dropped.
    [
      "ghi789",
      "QFA42   ",
      "Australia",
      1,
      1,
      null,
      null,
      1000,
      false,
      100,
      10,
      0,
    ],
  ],
};

function fetchReturning(body: unknown, status = 200): typeof fetch {
  return (async () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })) as unknown as typeof fetch;
}

describe("OpenSkyProvider mapping", () => {
  it("maps state vectors to the Flight model, trimming and dropping unplaceable rows", async () => {
    const provider = createOpenSkyProvider(fetchReturning(sample));
    const flights = await provider.getFlights(box);

    expect(flights).toEqual([
      {
        callsign: "ANZ123",
        originCountry: "New Zealand",
        lat: -41.3,
        lon: 174.8,
        altitudeM: 3200.5,
        speedMs: 220.4,
        headingDeg: 95.2,
      },
      {
        callsign: "",
        originCountry: "Australia",
        lat: -41.2,
        lon: 174.9,
        altitudeM: null,
        speedMs: null,
        headingDeg: null,
      },
    ]);
  });

  it("passes an abort signal to fetch so a hung request can't stall the poller", async () => {
    let init: RequestInit | undefined;
    const spyFetch = (async (_input: string | URL, options?: RequestInit) => {
      init = options;
      return new Response(JSON.stringify({ time: 0, states: null }), {
        status: 200,
      });
    }) as unknown as typeof fetch;

    const provider = createOpenSkyProvider(spyFetch, 5000);
    await provider.getFlights(box);

    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("propagates an abort error (timed-out fetch) rather than hanging", async () => {
    const provider = createOpenSkyProvider(
      (async () => {
        throw new DOMException("The operation was aborted.", "AbortError");
      }) as unknown as typeof fetch,
      5000,
    );
    await expect(provider.getFlights(box)).rejects.toThrow(/abort/i);
  });

  it("requests the configured bounding box", async () => {
    let calledUrl = "";
    const spyFetch = (async (input: string | URL) => {
      calledUrl = String(input);
      return new Response(JSON.stringify({ time: 0, states: null }), {
        status: 200,
      });
    }) as unknown as typeof fetch;

    const provider = createOpenSkyProvider(spyFetch);
    await provider.getFlights(box);

    expect(calledUrl).toContain("lamin=-41.5");
    expect(calledUrl).toContain("lomin=174.5");
    expect(calledUrl).toContain("lamax=-41.1");
    expect(calledUrl).toContain("lomax=175");
  });
});

describe("OpenSkyProvider failure modes", () => {
  it("returns [] for an empty upstream response (no flights, not an error)", async () => {
    const empty = createOpenSkyProvider(
      fetchReturning({ time: 0, states: [] }),
    );
    expect(await empty.getFlights(box)).toEqual([]);

    const nullStates = createOpenSkyProvider(
      fetchReturning({ time: 0, states: null }),
    );
    expect(await nullStates.getFlights(box)).toEqual([]);
  });

  it("throws RateLimitError on 429", async () => {
    const provider = createOpenSkyProvider(fetchReturning({}, 429));
    await expect(provider.getFlights(box)).rejects.toBeInstanceOf(
      RateLimitError,
    );
  });

  it("throws UpstreamError on other non-OK responses (500)", async () => {
    const provider = createOpenSkyProvider(fetchReturning({}, 500));
    await expect(provider.getFlights(box)).rejects.toBeInstanceOf(
      UpstreamError,
    );
  });

  it("propagates a network error (fetch rejects)", async () => {
    const provider = createOpenSkyProvider((async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch);
    await expect(provider.getFlights(box)).rejects.toThrow("network down");
  });
});
