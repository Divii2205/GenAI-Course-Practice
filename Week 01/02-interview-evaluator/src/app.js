import express from "express";
import { validateEvaluationRequest } from "./validation.js";

/**
 * Builds the Express app. The evaluator is injected so the HTTP layer can be
 * tested without calling Gemini.
 */
export function createApp({ evaluate }) {
  const app = express();
  app.use(express.json({ limit: "32kb" }));

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.post("/interview/evaluate", async (req, res) => {
    // Validate BEFORE making a paid model call.
    const validation = validateEvaluationRequest(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: "Invalid request.", details: validation.errors });
    }

    try {
      const feedback = await evaluate(validation.value);
      if (typeof feedback !== "string" || feedback.trim() === "") {
        console.error("[interview] Model returned an empty evaluation.");
        return res.status(502).json({ error: "The AI service returned an empty evaluation. Please try again." });
      }
      return res.status(200).json({ response: feedback.trim() });
    } catch (error) {
      console.error("[interview] Model call failed:", error?.message ?? error);
      return res.status(502).json({ error: "The AI service is currently unavailable. Please try again later." });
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
    console.error("[interview] Unexpected error:", err?.message ?? err);
    return res.status(500).json({ error: "Internal server error." });
  });

  return app;
}
