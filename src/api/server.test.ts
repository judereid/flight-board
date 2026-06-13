import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Config } from "../config.js";
import { createServer } from "./server.js";

const config: Config = {
  lat: -41.2865,
  lon: 174.7762,
  radiusKm: 15,
  pollIntervalS: 15,
  port: 0,
};

const server = createServer(config);
let baseUrl: string;

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((err) => (err ? reject(err) : resolve())),
  );
});

describe("GET /api/flights", () => {
  it("returns 200, JSON content-type and an empty array", async () => {
    const res = await fetch(`${baseUrl}/api/flights`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
    expect(await res.json()).toEqual([]);
  });
});
