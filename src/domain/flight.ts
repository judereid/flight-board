/**
 * Normalized aircraft currently overhead. This is the contract returned by
 * `GET /api/flights` and rendered by the browser. Fields that the upstream may
 * omit are nullable; position (lat/lon) is required — a flight we can't place is
 * dropped before it becomes a Flight.
 */
export interface Flight {
  /** Trimmed callsign; "" when the upstream reports none. */
  callsign: string;
  /** Country the aircraft's operator is registered in. */
  originCountry: string;
  /** Latitude, degrees. */
  lat: number;
  /** Longitude, degrees. */
  lon: number;
  /** Barometric altitude, metres. */
  altitudeM: number | null;
  /** Ground speed, metres per second. */
  speedMs: number | null;
  /** True track / heading, degrees clockwise from north. */
  headingDeg: number | null;
}
