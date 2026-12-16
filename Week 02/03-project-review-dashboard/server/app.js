import express from "express";
import cors from "cors";
import { createRubric, listRubrics, createSubmission, listSubmissions } from "./controllers/records.js";
import { createReviewHandlers } from "./controllers/reviews.js";
import { geminiLlm } from "./services/llm.service.js";

/** Builds the Express app. Tests pass a fake `llm`; the real one is Gemini through LangChain. */
export function createApp({ llm = geminiLlm } = {}) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5203" }));
  app.use(express.json({ limit: "100kb" }));
  const reviews = createReviewHandlers({ llm });

  app.get("/", (req, res) => res.json({ message: "Project Review API is running" }));
  app.route("/api/rubrics").get(listRubrics).post(createRubric);
  app.route("/api/submissions").get(listSubmissions).post(createSubmission);
  app.route("/api/submissions/:id/reviews").get(reviews.listForSubmission).post(reviews.generateDraft);
  app.patch("/api/reviews/:id/approve", reviews.approve);

  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must be valid JSON." });
    if (err.type === "entity.too.large") return res.status(413).json({ error: "Request body is too large." });
    console.error(err.name, err.message);
    return res.status(500).json({ error: "Server error" });
  });
  return app;
}
