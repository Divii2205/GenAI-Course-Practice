/** Small, testable helpers for the AI plan preview panel. */

export const MAX_PLAN_TEXT = 50000;

/** True when the goal was edited after the preview was made. */
export function isPreviewStale(preview, goals) {
  if (!preview) return false;
  const goal = goals.find((g) => g._id === preview.goalId);
  return !goal || goal.updatedAt !== preview.goalVersion;
}

/** Checks the draft text before sending it. Returns an error message or "". */
export function draftProblem(text) {
  if (!text.trim()) return "The plan text cannot be empty.";
  if (text.length > MAX_PLAN_TEXT) return `The plan text must be at most ${MAX_PLAN_TEXT.toLocaleString()} characters.`;
  return "";
}

/** The confirm request body: the student's approved (possibly edited) draft. */
export function confirmBody(preview, text) {
  return { goalId: preview.goalId, goalVersion: preview.goalVersion, previewId: preview.previewId, generatedPlan: text };
}

/** A friendly message for each error status. */
export function errorMessage(error) {
  switch (error?.status) {
    case 400:
      return error.message;
    case 404:
      return "This goal no longer exists. Refresh the page.";
    case 409:
      return "The goal changed after this preview. Please preview again.";
    case 502:
      return "The AI could not create a plan right now. Please try again.";
    default:
      return error?.message || "Something went wrong. Please try again.";
  }
}
