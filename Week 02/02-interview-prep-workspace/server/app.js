import express from "express";
import cors from "cors";
import profiles from "./routes/profiles.js";
import { createPracticeRouter } from "./routes/practice.js";
import { createPracticeHandlers } from "./controllers/practice.js";
import { geminiLlm } from "./services/llm.service.js";

/** Builds the Express app. Tests pass a fake `llm`; the real one is Gemini through LangChain. */
export function createApp({ llm = geminiLlm } = {}) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5202" }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/", (req, res) => res.json({ message: "Interview Prep API is running" }));
  app.use("/api/profiles", profiles);
  app.use("/api/practice", createPracticeRouter(createPracticeHandlers({ llm })));

  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must be valid JSON." });
    if (err.type === "entity.too.large") return res.status(413).json({ error: "Request body is too large." });
    console.error(err.name, err.message);
    return res.status(500).json({ error: "Server error" });
  });
  return app;
}
