/** Small, testable helpers for the review dashboard. */

/**
 * Turns lines like "Functionality: Endpoints work" into
 * [{ name: "Functionality", description: "Endpoints work" }]. Blank lines are skipped.
 * Returns { criteria } or { error }.
 */
export function parseCriteria(text) {
  const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return { error: "Add at least one criterion." };
  if (lines.length > 10) return { error: "Use at most 10 criteria." };
  const criteria = [];
  for (const line of lines) {
    const i = line.indexOf(":");
    const name = i > 0 ? line.slice(0, i).trim() : "";
    const description = i > 0 ? line.slice(i + 1).trim() : "";
    if (!name || !description) return { error: `Write each criterion as "Name: description" (problem: "${line}").` };
    criteria.push({ name, description });
  }
  return { criteria };
}

/** A draft can be approved only if no review of this submission is approved yet. */
export function canApprove(review, reviews) {
  return review.status === "draft" && !reviews.some((r) => r.status === "approved");
}

/** Label shown on each review card. */
export function reviewLabel(review, reviews) {
  if (review.status === "approved") return "Approved";
  return reviews.some((r) => r.status === "approved") ? "Comparison draft" : "Draft — not approved";
}
