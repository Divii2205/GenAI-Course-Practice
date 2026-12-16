import { loadConfig } from "./config.js";
import { createChatModel, createEvaluator } from "./evaluator.js";
import { createApp } from "./app.js";

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

// The chat model is created once and reused for every request.
const llm = createChatModel(config);
const app = createApp({ evaluate: createEvaluator(llm) });

app.listen(config.port, () => {
  console.log(`Interview feedback API listening on http://localhost:${config.port}`);
  console.log(`Models: ${config.models.join(" → ")} (API key loaded: yes)`);
});
