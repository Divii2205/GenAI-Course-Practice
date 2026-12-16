/**
 * Date rules for AI study plans. Plain JavaScript, no AI: the model cannot be trusted
 * to enforce these, so the server checks them before any model call.
 */

export const MAX_PLAN_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight UTC of the given date, as a number of milliseconds. */
function utcMidnight(date) {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Number of calendar days from today to the deadline, counting BOTH days (UTC).
 * Deadline today -> 1. Deadline in 4 days -> 5. Deadline yesterday -> 0.
 */
export function inclusiveUtcDays(deadline, now = new Date()) {
  return Math.round((utcMidnight(deadline) - utcMidnight(now)) / DAY_MS) + 1;
}

/**
 * Checks that a goal can get an AI plan today.
 * Returns { ok: true, days, availableHours } or { ok: false, error }.
 */
export function checkPlanWindow(goal, now = new Date()) {
  const deadline = new Date(goal.deadline);
  if (Number.isNaN(deadline.getTime())) return { ok: false, error: "The goal has no valid deadline." };

  const days = inclusiveUtcDays(deadline, now);
  if (days < 1) return { ok: false, error: "The goal's deadline has already passed." };
  if (days > MAX_PLAN_DAYS) {
    return { ok: false, error: `AI plans support up to ${MAX_PLAN_DAYS} days. This goal needs ${days} days.` };
  }

  // Round to 2 decimals to avoid floating-point noise like 7.499999.
  const availableHours = Math.round(days * goal.hoursPerDay * 100) / 100;
  return { ok: true, days, availableHours };
}
