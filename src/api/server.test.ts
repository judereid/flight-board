import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import type { Flight } from "../domain/flight.js";
import type { FlightCache } from "../poller/poller.js";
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

function cacheOf(flights: Flight[]): FlightCache {
  return { getSnapshot: () => flights };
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
  it("returns the cached snapshot as JSON", async () => {
    await withServer(cacheOf(sampleFlights), async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/flights`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toMatch(/application\/json/);
      expect(await res.json()).toEqual(sampleFlights);
    });
  });

  it("returns an empty array when the cache is empty", async () => {
    await withServer(cacheOf([]), async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/flights`);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([]);
    });
  });
});
