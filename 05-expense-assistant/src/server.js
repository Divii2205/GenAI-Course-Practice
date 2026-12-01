import { loadConfig } from "./config.js";
import { createExpenseStore } from "./store.js";
import { createExpenseAgent } from "./agent.js";
import { createExpenseService } from "./expense-service.js";
import { createApp } from "./app.js";

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

// In-memory data: any expense added through the bonus tool is lost on restart.
const store = createExpenseStore();
const agent = createExpenseAgent(config, store);
const app = createApp({ answerExpenseQuestion: createExpenseService(agent) });

app.listen(config.port, () => {
  console.log(`Expense assistant API listening on http://localhost:${config.port}`);
  console.log(`Models: ${config.models.join(" → ")} (API key loaded: yes)`);
});
