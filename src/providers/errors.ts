/**
 * Explicit upstream failure modes a FlightProvider may throw. The poller branches
 * on these to decide between "serve last-good at the normal cadence" and "back
 * off". Anything else (e.g. a network error) propagates as a plain Error.
 */

/** The upstream rate-limited us (HTTP 429). The poller backs off on this. */
export class RateLimitError extends Error {
  constructor(message = "Upstream rate limited (429)") {
    super(message);
    this.name = "RateLimitError";
  }
}

/** The upstream returned a non-OK status that isn't a rate limit (e.g. 500). */
export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}
