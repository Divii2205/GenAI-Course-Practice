import { Router } from "express";
import { listPlans, getPlan, createPlan, updatePlan, deletePlan } from "../controllers/plans.js";

/**
 * Plan routes. The old "generate and save at once" route is replaced by
 * preview (AI draft, nothing saved) and confirm (save the approved draft, no AI call).
 */
export function createPlansRouter({ preview, confirm }) {
  const router = Router();
  router.post("/preview", preview);
  router.post("/confirm", confirm);
  router.route("/").get(listPlans).post(createPlan);
  router.route("/:id").get(getPlan).patch(updatePlan).delete(deletePlan);
  return router;
}
