import { createServer } from "./api/server.js";
import { loadConfig } from "./config.js";
import { createOpenSkyProvider } from "./providers/openSkyProvider.js";

const config = loadConfig();
const provider = createOpenSkyProvider();
const server = createServer(config, provider);

server.listen(config.port, () => {
  console.log(`flight-board listening on http://localhost:${config.port}`);
});
