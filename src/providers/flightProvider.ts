import type { BoundingBox } from "../domain/boundingBox.js";
import type { Flight } from "../domain/flight.js";

/**
 * Port for the upstream flight source. The API depends on this interface, never
 * on a concrete provider, so the upstream is swappable and mockable in tests.
 */
export interface FlightProvider {
  /** Current flights within the bounding box, normalized to the domain model. */
  getFlights(box: BoundingBox): Promise<Flight[]>;
}
