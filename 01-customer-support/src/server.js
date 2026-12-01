import { loadConfig } from "./config.js";
import { createReplyGenerator } from "./gemini.js";
import { createApp } from "./app.js";

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const generateReply = createReplyGenerator(config);
const app = createApp({ generateReply });

app.listen(config.port, () => {
  console.log(`Customer support API listening on http://localhost:${config.port}`);
  console.log(`Models: ${config.models.join(" → ")} (API key loaded: yes)`);
});
