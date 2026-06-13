import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer as createHttpServer, type Server } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import type { Config } from "../config.js";
import { boundingBox } from "../domain/boundingBox.js";
import type { FlightProvider } from "../providers/flightProvider.js";

/** Built frontend lives here (Vite outputs web/dist); one process serves API + this. */
const WEB_DIST = fileURLToPath(new URL("../../web/dist", import.meta.url));

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
};

/**
 * Build the HTTP server: `GET /api/flights` returns the current flights for the
 * configured bounding box via the provider; everything else is served from the
 * built frontend. (Per-request fetch is fine for this slice; slice 2 adds the
 * poller + cache so the upstream isn't hit on every request.)
 */
export function createServer(config: Config, provider: FlightProvider): Server {
  const box = boundingBox(config.lat, config.lon, config.radiusKm);

  return createHttpServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");

    if (url.pathname === "/api/flights") {
      try {
        const flights = await provider.getFlights(box);
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
        });
        res.end(JSON.stringify(flights));
      } catch (err) {
        // Minimal guard so a failed upstream call doesn't hang the socket.
        // Real resilience (last-good / rate-limit handling) is slice 3.
        console.error("GET /api/flights failed:", err);
        res.writeHead(500, {
          "Content-Type": "application/json; charset=utf-8",
        });
        res.end(JSON.stringify({ error: "Failed to fetch flights" }));
      }
      return;
    }

    await serveStatic(url.pathname, res);
  });
}

async function serveStatic(
  pathname: string,
  res: import("node:http").ServerResponse,
): Promise<void> {
  // Resolve within WEB_DIST and reject any path that escapes it.
  const relative =
    pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const filePath = normalize(join(WEB_DIST, relative));
  if (!filePath.startsWith(WEB_DIST)) {
    res.writeHead(403).end("Forbidden");
    return;
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("not a file");
    res.writeHead(200, {
      "Content-Type":
        CONTENT_TYPES[extname(filePath)] ?? "application/octet-stream",
    });
    createReadStream(filePath).pipe(res);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found. Build the frontend with `npm run build:web`.");
  }
}
