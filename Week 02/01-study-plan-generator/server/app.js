import express from "express";
import cors from "cors";
import goals from "./routes/goals.js";
import { createPlansRouter } from "./routes/plans.js";
import ai from "./routes/ai.js";
import { createPlanPreviewHandlers } from "./controllers/planPreview.js";
import { generateStudyPlan } from "./services/planner.service.js";

/**
 * Builds the Express app without connecting to MongoDB or listening on a port,
 * so tests can pass in a fake planner and a fixed clock.
 */
export function createApp({ planner = generateStudyPlan, now } = {}) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5201" }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/", (req, res) => res.json({ message: "StudyPilot API is running" }));
  app.use("/api/goals", goals);
  app.use("/api/plans", createPlansRouter(createPlanPreviewHandlers({ generateStudyPlan: planner, now })));
  app.use("/api/ai", ai);

  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must be valid JSON." });
    if (err.name === "ValidationError" || err.name === "CastError" || err.status === 400) {
      return res.status(400).json({ error: err.message });
    }
    console.error(err.name, err.message);
    res.status(500).json({ error: "Server error" });
  });
  return app;
}
