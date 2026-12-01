import express from "express";
import { validateSupportRequest } from "./validation.js";

/**
 * Builds the Express app. The reply generator is injected so the HTTP layer
 * can be tested without calling Gemini.
 */
export function createApp({ generateReply }) {
  const app = express();
  app.use(express.json({ limit: "16kb" }));

  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  app.post("/support/reply", async (req, res) => {
    // Validate BEFORE making a paid model call.
    const validation = validateSupportRequest(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: "Invalid request.", details: validation.errors });
    }

    try {
      const reply = await generateReply(validation.value);
      if (typeof reply !== "string" || reply.trim() === "") {
        console.error("[support] Gemini returned an empty reply.");
        return res.status(502).json({ error: "The AI service returned an empty reply. Please try again." });
      }
      return res.status(200).json({ response: reply.trim() });
    } catch (error) {
      console.error("[support] Gemini call failed:", error?.message ?? error);
      return res.status(502).json({ error: "The AI service is currently unavailable. Please try again later." });
    }
  });

  app.use((_req, res) => res.status(404).json({ error: "Route not found." }));

  // Malformed JSON and oversized bodies are client errors.
  app.use((err, _req, res, _next) => {
    if (err?.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Request body must be valid JSON." });
    }
    if (err?.type === "entity.too.large") {
      return res.status(413).json({ error: "Request body is too large." });
    }
    console.error("[support] Unexpected error:", err?.message ?? err);
    return res.status(500).json({ error: "Internal server error." });
  });

  return app;
}
