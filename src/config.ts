/**
 * Typed, validated config from env. The single source of constants for the app —
 * no magic numbers elsewhere. Missing or invalid values fail fast with a clear error.
 */
export interface Config {
  /** Home latitude for the "overhead" bounding box, degrees. */
  lat: number;
  /** Home longitude for the "overhead" bounding box, degrees. */
  lon: number;
  /** Radius around home defining "overhead", kilometres. */
  radiusKm: number;
  /** How often the backend polls the upstream API, seconds. */
  pollIntervalS: number;
  /** Abort an upstream fetch after this many seconds so a hung poll can't stall forever. */
  fetchTimeoutS: number;
  /** Port the server listens on. */
  port: number;
}

type Env = Record<string, string | undefined>;

interface NumberSpec {
  envKey: string;
  min: number;
  max: number;
}

const SPECS: Record<keyof Config, NumberSpec> = {
  lat: { envKey: "FLIGHTBOARD_LAT", min: -90, max: 90 },
  lon: { envKey: "FLIGHTBOARD_LON", min: -180, max: 180 },
  radiusKm: { envKey: "FLIGHTBOARD_RADIUS_KM", min: 0, max: 20_000 },
  pollIntervalS: { envKey: "FLIGHTBOARD_POLL_INTERVAL_S", min: 1, max: 86_400 },
  fetchTimeoutS: { envKey: "FLIGHTBOARD_FETCH_TIMEOUT_S", min: 1, max: 300 },
  port: { envKey: "PORT", min: 0, max: 65_535 },
};

function parseNumber(env: Env, { envKey, min, max }: NumberSpec): number {
  const raw = env[envKey];
  if (raw === undefined || raw.trim() === "") {
    throw new Error(`Config error: ${envKey} is required but missing.`);
  }
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error(`Config error: ${envKey} must be a number, got "${raw}".`);
  }
  if (value < min || value > max) {
    throw new Error(
      `Config error: ${envKey} must be between ${min} and ${max}, got ${value}.`,
    );
  }
  return value;
}

/** Parse and validate config from an env object (defaults to process.env). */
export function loadConfig(env: Env = process.env): Config {
  return {
    lat: parseNumber(env, SPECS.lat),
    lon: parseNumber(env, SPECS.lon),
    radiusKm: parseNumber(env, SPECS.radiusKm),
    pollIntervalS: parseNumber(env, SPECS.pollIntervalS),
    fetchTimeoutS: parseNumber(env, SPECS.fetchTimeoutS),
    port: parseNumber(env, SPECS.port),
  };
}
