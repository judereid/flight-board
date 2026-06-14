import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";

const validEnv = {
  FLIGHTBOARD_LAT: "-41.2865",
  FLIGHTBOARD_LON: "174.7762",
  FLIGHTBOARD_RADIUS_KM: "15",
  FLIGHTBOARD_POLL_INTERVAL_S: "15",
  FLIGHTBOARD_FETCH_TIMEOUT_S: "10",
  PORT: "8080",
};

describe("loadConfig", () => {
  it("parses a valid env into a typed config", () => {
    expect(loadConfig(validEnv)).toEqual({
      lat: -41.2865,
      lon: 174.7762,
      radiusKm: 15,
      pollIntervalS: 15,
      fetchTimeoutS: 10,
      port: 8080,
    });
  });

  it("throws a clear error when a required value is missing", () => {
    const { PORT, ...missingPort } = validEnv;
    expect(() => loadConfig(missingPort)).toThrowError(/PORT/);
  });

  it("throws a clear error when a value is not a number", () => {
    expect(() =>
      loadConfig({ ...validEnv, FLIGHTBOARD_LAT: "abc" }),
    ).toThrowError(/FLIGHTBOARD_LAT/);
  });

  it("throws a clear error when a value is out of range", () => {
    expect(() =>
      loadConfig({ ...validEnv, FLIGHTBOARD_LAT: "200" }),
    ).toThrowError(/FLIGHTBOARD_LAT/);
  });
});
