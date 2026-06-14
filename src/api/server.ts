import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer as createHttpServer, type Server } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { FlightCache } from "../poller/poller.js";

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
 * Build the HTTP server: `GET /api/flights` returns the poller's cached snapshot
 * (no upstream call per request); everything else is served from the built
 * frontend. The HTTP layer is ignorant of the upstream — only the poller talks
 * to the provider.
 */
export function createServer(cache: FlightCache): Server {
  return createHttpServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");

    if (url.pathname === "/api/flights") {
      const { flights, lastUpdated } = cache.getSnapshot();
      const body = {
        flights,
        lastUpdated:
          lastUpdated === null ? null : new Date(lastUpdated).toISOString(),
      };
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(body));
      return;
    }

    await serveStatic(url.pathname, res);
  });
}

/** Exported for testing the path-traversal guard directly. */
export async function serveStatic(
  pathname: string,
  res: import("node:http").ServerResponse,
): Promise<void> {
  // Resolve within WEB_DIST and reject any path that escapes it. Compare against
  // WEB_DIST + sep (not a bare prefix) so a sibling like `web/dist-evil` — which
  // shares the "web/dist" string prefix — can't satisfy the check.
  const relative =
    pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const filePath = normalize(join(WEB_DIST, relative));
  if (filePath !== WEB_DIST && !filePath.startsWith(WEB_DIST + sep)) {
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
