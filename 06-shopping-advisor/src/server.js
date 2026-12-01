import { loadConfig } from "./config.js";
import { createShoppingAgent } from "./agent.js";
import { createShoppingService } from "./shopping-service.js";
import { createApp } from "./app.js";

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const agent = createShoppingAgent(config);
const app = createApp({ answerShoppingQuestion: createShoppingService(agent) });

app.listen(config.port, () => {
  console.log(`Shopping advisor API listening on http://localhost:${config.port}`);
  console.log(`Models: ${config.models.join(" → ")} (Gemini key loaded: yes, Tavily key loaded: yes)`);
});
