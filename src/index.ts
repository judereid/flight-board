import { createServer } from "./api/server.js";
import { loadConfig } from "./config.js";
import { boundingBox } from "./domain/boundingBox.js";
import { createPoller, systemClock } from "./poller/poller.js";
import { createOpenSkyProvider } from "./providers/openSkyProvider.js";

const config = loadConfig();
const provider = createOpenSkyProvider(fetch, config.fetchTimeoutS * 1000);
const box = boundingBox(config.lat, config.lon, config.radiusKm);

const poller = createPoller({
  provider,
  box,
  intervalMs: config.pollIntervalS * 1000,
  clock: systemClock,
});
poller.start();

const server = createServer(poller);
server.listen(config.port, () => {
  console.log(`flight-board listening on http://localhost:${config.port}`);
});
