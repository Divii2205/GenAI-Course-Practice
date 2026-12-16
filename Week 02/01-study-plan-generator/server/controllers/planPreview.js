import crypto from "node:crypto";
import mongoose from "mongoose";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { checkPlanWindow } from "../utils/calendar.js";

/** The StudyPlan model allows at most 50,000 characters of plan text. */
export const MAX_PLAN_TEXT = 50000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendError(res, error) {
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
  console.error("[plans] Unexpected error:", error?.name, error?.message);
  return res.status(500).json({ error: "Server error. Please try again." });
}

/**
 * AI plan preview and confirmation.
 * - preview: reads the goal, checks dates, asks the AI, returns the draft. Never writes to MongoDB.
 * - confirm: saves the draft the student approved. Never calls the AI.
 * The planner and the clock are passed in so they can be replaced in tests.
 */
export function createPlanPreviewHandlers({ generateStudyPlan, now = () => new Date() }) {
  async function loadGoal(goalId) {
    if (typeof goalId !== "string" || !mongoose.isValidObjectId(goalId)) {
      throw new HttpError(400, "A valid goalId is required.");
    }
    let goal;
    try {
      goal = await StudyGoal.findById(goalId);
    } catch (error) {
      console.error("[plans] Database read failed:", error.message);
      throw new HttpError(500, "Database error while reading the goal.");
    }
    if (!goal) throw new HttpError(404, "Study goal not found.");
    return goal;
  }

  function checkDates(goal) {
    const window = checkPlanWindow(goal, now());
    if (!window.ok) throw new HttpError(400, window.error);
    return window;
  }

  async function preview(req, res) {
    try {
      // Hours, deadline and topics come from the database, never from the request.
      const goal = await loadGoal(req.body?.goalId);
      const { days, availableHours } = checkDates(goal);

      let generatedPlan;
      try {
        generatedPlan = (await generateStudyPlan(goal, days))?.trim();
      } catch (error) {
        console.error("[plans] AI call failed:", error.message);
        throw new HttpError(502, "The AI service could not create a plan. Please try again.");
      }
      if (!generatedPlan) throw new HttpError(502, "The AI service returned an empty plan. Please try again.");

      console.log(`[plans] preview for goal ${goal._id}: ${days} day(s), ${availableHours} h — nothing saved`);
      return res.status(200).json({
        goalId: String(goal._id),
        days,
        availableHours,
        goalVersion: goal.updatedAt.toISOString(),
        previewId: crypto.randomUUID(),
        generatedPlan,
      });
    } catch (error) {
      return sendError(res, error);
    }
  }

  async function confirm(req, res) {
    try {
      const { goalId, goalVersion, generatedPlan, previewId } = req.body ?? {};

      if (typeof generatedPlan !== "string" || !generatedPlan.trim()) {
        throw new HttpError(400, "generatedPlan must be non-empty text.");
      }
      if (generatedPlan.length > MAX_PLAN_TEXT) {
        throw new HttpError(400, `generatedPlan must be at most ${MAX_PLAN_TEXT} characters.`);
      }
      if (typeof goalVersion !== "string" || Number.isNaN(Date.parse(goalVersion))) {
        throw new HttpError(400, "goalVersion from the preview is required.");
      }
      if (previewId !== undefined && (typeof previewId !== "string" || !UUID.test(previewId))) {
        throw new HttpError(400, "previewId must be the id returned by the preview.");
      }

      const goal = await loadGoal(goalId);
      // If the goal was edited after the preview, the draft may not fit any more.
      if (goal.updatedAt.toISOString() !== new Date(goalVersion).toISOString()) {
        throw new HttpError(409, "The goal changed after this preview. Please create a new preview.");
      }
      checkDates(goal); // the deadline may have passed since the preview

      // Bonus: the same preview can only be saved once.
      if (previewId) {
        const existing = await StudyPlan.findOne({ previewId });
        if (existing) return res.status(200).json({ ...existing.toJSON(), duplicate: true });
      }

      let plan;
      try {
        plan = await StudyPlan.create({
          goalId: goal._id,
          title: `AI Study Plan: ${goal.subject}`.slice(0, 120),
          generatedPlan: generatedPlan.trim(),
          source: "ai",
          tasks: [],
          ...(previewId ? { previewId } : {}),
        });
      } catch (error) {
        if (error?.code === 11000 && previewId) {
          // Two clicks raced each other: return the plan the first one saved.
          const existing = await StudyPlan.findOne({ previewId });
          if (existing) return res.status(200).json({ ...existing.toJSON(), duplicate: true });
        }
        if (error?.name === "ValidationError") throw new HttpError(400, error.message);
        console.error("[plans] Database write failed:", error.message);
        throw new HttpError(500, "Database error while saving the plan.");
      }

      console.log(`[plans] confirmed plan ${plan._id} for goal ${goal._id} (no AI call)`);
      return res.status(201).json(plan);
    } catch (error) {
      return sendError(res, error);
    }
  }

  return { preview, confirm };
}
