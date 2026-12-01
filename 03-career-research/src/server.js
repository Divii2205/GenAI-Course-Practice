import { loadConfig } from "./config.js";
import { createCareerAgent } from "./agent.js";
import { createCareerService } from "./career-service.js";
import { createApp } from "./app.js";

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

// Model, search tool and agent are created once and reused across requests.
const agent = createCareerAgent(config);
const app = createApp({ analyzeCareer: createCareerService(agent) });

app.listen(config.port, () => {
  console.log(`Career research API listening on http://localhost:${config.port}`);
  console.log(`Models: ${config.models.join(" → ")} (Gemini key loaded: yes, Tavily key loaded: yes)`);
});
