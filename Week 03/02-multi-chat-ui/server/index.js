import "./config/env.js";
import { readValue, geminiModels } from "./config/env.js";
import { createApp } from "./app.js";
import { HISTORY_MODES } from "./services/history/index.js";

const missing = [];
if (!readValue(process.env.GEMINI_API_KEY)) missing.push("GEMINI_API_KEY");
if (geminiModels().length === 0) missing.push("GEMINI_MODEL");
if (missing.length) {
  console.error(`Missing setting(s): ${missing.join(", ")}. Add them to the shared .env in the repo's top folder.`);
  process.exit(1);
}

// Teaching stage: --mode=stateless|array|map on the command line, or HISTORY_MODE in .env. Default: map.
const modeArg = process.argv.find((a) => a.startsWith("--mode="))?.slice("--mode=".length);
const mode = modeArg || process.env.HISTORY_MODE || "map";
if (!HISTORY_MODES.includes(mode)) {
  console.error(`HISTORY_MODE must be one of: ${HISTORY_MODES.join(", ")}`);
  process.exit(1);
}

const port = process.env.PORT || 8202;
createApp({ mode }).listen(port, () => {
  console.log(`Memory tutor API listening on ${port} (history mode: ${mode})`);
  console.log("Models:", geminiModels().join(" → "));
  console.log("Conversation history lives in server RAM: it is lost when the server restarts.");
});
