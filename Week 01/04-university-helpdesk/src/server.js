import { loadConfig } from "./config.js";
import { createHelpdeskAgent } from "./agent.js";
import { createHelpdeskService } from "./helpdesk-service.js";
import { createApp } from "./app.js";

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const agent = createHelpdeskAgent(config);
const app = createApp({ answerQuestion: createHelpdeskService(agent) });

app.listen(config.port, () => {
  console.log(`University helpdesk API listening on http://localhost:${config.port}`);
  console.log(`Models: ${config.models.join(" → ")} (API key loaded: yes)`);
});
