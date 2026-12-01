import express from "express";
import { validateExpenseRequest } from "./validation.js";

/** Builds the Express app. The answering service is injected for testability. */
export function createApp({ answerExpenseQuestion }) {
  const app = express();
  app.use(express.json({ limit: "16kb" }));

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.post("/expenses/chat", async (req, res) => {
    const validation = validateExpenseRequest(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: "Invalid request.", details: validation.errors });
    }

    try {
      const answer = await answerExpenseQuestion(validation.value);
      if (typeof answer !== "string" || answer.trim() === "") {
        return res.status(502).json({ error: "The AI service returned an empty answer. Please try again." });
      }
      return res.status(200).json({ response: answer.trim() });
    } catch (error) {
      console.error("[expenses] Agent call failed:", error?.message ?? error);
      return res.status(502).json({ error: "The AI service failed to generate an answer. Please try again later." });
    }
  });

  app.use((_req, res) => res.status(404).json({ error: "Route not found." }));

  app.use((err, _req, res, _next) => {
    if (err?.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Request body must be valid JSON." });
    }
    if (err?.type === "entity.too.large") {
      return res.status(413).json({ error: "Request body is too large." });
    }
    console.error("[expenses] Unexpected error:", err?.message ?? err);
    return res.status(500).json({ error: "Internal server error." });
  });

  return app;
}
