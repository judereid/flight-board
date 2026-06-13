/** A geographic box, in the field names OpenSky's `states/all` expects. */
export interface BoundingBox {
  lamin: number;
  lomin: number;
  lamax: number;
  lomax: number;
}

/** Mean kilometres per degree of latitude (constant everywhere). */
const KM_PER_DEGREE_LAT = 111.32;

/**
 * Bounding box of `radiusKm` around (lat, lon). Latitude degrees are constant;
 * longitude degrees shrink with latitude, so we widen the longitude span by
 * 1/cos(lat) to keep the box ~radiusKm in every direction.
 */
export function boundingBox(
  lat: number,
  lon: number,
  radiusKm: number,
): BoundingBox {
  const deltaLat = radiusKm / KM_PER_DEGREE_LAT;
  const deltaLon =
    radiusKm / (KM_PER_DEGREE_LAT * Math.cos((lat * Math.PI) / 180));
  return {
    lamin: lat - deltaLat,
    lamax: lat + deltaLat,
    lomin: lon - deltaLon,
    lomax: lon + deltaLon,
  };
}
