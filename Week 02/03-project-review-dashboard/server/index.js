import "./config/env.js";
import { readValue, geminiModels } from "./config/env.js";
import { connectDB, hideUri } from "./config/db.js";
import { createApp } from "./app.js";

const missing = [];
if (!readValue(process.env.GEMINI_API_KEY)) missing.push("GEMINI_API_KEY");
if (geminiModels().length === 0) missing.push("GEMINI_MODEL");
if (!readValue(process.env.MONGO_URI)) missing.push("MONGO_URI");
if (missing.length) {
  console.error(`Missing setting(s): ${missing.join(", ")}. Add them to the shared .env in the repo's top folder.`);
  process.exit(1);
}

try {
  await connectDB();
  const port = process.env.PORT || 8103;
  createApp().listen(port, () => {
    console.log("Project Review API listening on", port);
    console.log("Models:", geminiModels().join(" → "));
  });
} catch (err) {
  console.error("Database startup failed:", err.name, hideUri(err.message));
  process.exit(1);
}
