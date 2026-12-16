import express from "express";
import cors from "cors";
import { createMongoHistory } from "./services/history/mongo.js";
import { createTutor } from "./services/tutor.service.js";
import { createTutorHandlers } from "./controllers/tutor.js";
import { geminiLlm } from "./services/llm.service.js";

/** Builds the app with MongoDB-backed history. Tests pass a fake `llm`. */
export function createApp({ llm = geminiLlm, trace = true } = {}) {
  const history = createMongoHistory();
  const handlers = createTutorHandlers({ chat: createTutor({ llm, history, trace }), history });

  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
  app.use(express.json({ limit: "32kb" }));
  app.get("/", (req, res) => res.json({ message: "Persistent tutor API is running", history: "mongodb" }));
  // The chat contract is unchanged from Assignments 01 and 02.
  app.post("/api/tutor/chat", handlers.postChat);
  app.delete("/api/tutor/conversations/:id", handlers.deleteConversation);
  // History retrieval: plain database reads, no AI.
  app.get("/api/conversations", handlers.listConversations);
  app.get("/api/conversations/:id/messages", handlers.getMessages);

  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must be valid JSON." });
    if (err.type === "entity.too.large") return res.status(413).json({ error: "Request body is too large." });
    console.error(err.name, err.message);
    return res.status(500).json({ error: "Server error" });
  });
  return app;
}
