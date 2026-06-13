import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import type { Flight } from "../domain/flight.js";
import type { FlightCache, Snapshot } from "../poller/poller.js";
import { createServer } from "./server.js";

const sampleFlights: Flight[] = [
  {
    callsign: "ANZ123",
    originCountry: "New Zealand",
    lat: -41.3,
    lon: 174.8,
    altitudeM: 3200,
    speedMs: 220,
    headingDeg: 95,
  },
];

function cacheOf(snapshot: Snapshot): FlightCache {
  return { getSnapshot: () => snapshot };
}

async function withServer(
  cache: FlightCache,
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const server = createServer(cache);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  try {
    const { port } = server.address() as AddressInfo;
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

describe("GET /api/flights", () => {
  it("returns the cached snapshot as { flights, lastUpdated } JSON", async () => {
    const ts = 1700000000000;
    await withServer(
      cacheOf({ flights: sampleFlights, lastUpdated: ts }),
      async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/flights`);
        expect(res.status).toBe(200);
        expect(res.headers.get("content-type")).toMatch(/application\/json/);
        expect(await res.json()).toEqual({
          flights: sampleFlights,
          lastUpdated: new Date(ts).toISOString(),
        });
      },
    );
  });

  it("reports lastUpdated null before the first successful poll", async () => {
    await withServer(
      cacheOf({ flights: [], lastUpdated: null }),
      async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/flights`);
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ flights: [], lastUpdated: null });
      },
    );
  });
});
