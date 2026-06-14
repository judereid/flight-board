import type { ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import type { Flight } from "../domain/flight.js";
import type { FlightCache, Snapshot } from "../poller/poller.js";
import { createServer, serveStatic } from "./server.js";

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

/** Capture the status/body serveStatic writes, without a real socket. */
function fakeRes(): {
  res: ServerResponse;
  result: { status?: number; body?: string };
} {
  const result: { status?: number; body?: string } = {};
  const res = {
    writeHead(status: number, _headers?: unknown) {
      result.status = status;
      return res;
    },
    end(body?: string) {
      if (typeof body === "string") result.body = body;
    },
  };
  return { res: res as unknown as ServerResponse, result };
}

describe("serveStatic path traversal", () => {
  it("rejects a sibling-directory escape (e.g. web/dist-evil), not just a bare prefix match", async () => {
    const { res, result } = fakeRes();
    // Resolves to .../web/dist-evil/... — shares the "web/dist" prefix but is
    // outside the directory. A bare startsWith would let it through; the
    // WEB_DIST + sep boundary must not.
    await serveStatic("/../dist-evil/secret.txt", res);
    expect(result.status).toBe(403);
  });

  it("does not serve an encoded-traversal path outside web/dist", async () => {
    const { res, result } = fakeRes();
    await serveStatic("/%2e%2e/%2e%2e/package.json", res);
    expect(result.status).not.toBe(200);
  });
});
