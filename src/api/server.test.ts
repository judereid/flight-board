import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import type { Config } from "../config.js";
import type { Flight } from "../domain/flight.js";
import type { FlightProvider } from "../providers/flightProvider.js";
import { createServer } from "./server.js";

const config: Config = {
  lat: -41.2865,
  lon: 174.7762,
  radiusKm: 15,
  pollIntervalS: 15,
  port: 0,
};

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

function providerReturning(flights: Flight[]): FlightProvider {
  return { getFlights: async () => flights };
}

async function withServer(
  provider: FlightProvider,
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const server = createServer(config, provider);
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
  it("returns the provider's flights as JSON", async () => {
    await withServer(providerReturning(sampleFlights), async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/flights`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toMatch(/application\/json/);
      expect(await res.json()).toEqual(sampleFlights);
    });
  });

  it("returns an empty array when there are no flights", async () => {
    await withServer(providerReturning([]), async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/flights`);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([]);
    });
  });
});
