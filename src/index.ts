import { createServer } from "./api/server.js";
import { loadConfig } from "./config.js";

const config = loadConfig();
const server = createServer(config);

server.listen(config.port, () => {
  console.log(`flight-board listening on http://localhost:${config.port}`);
});
