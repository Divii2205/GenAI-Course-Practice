// Date rules, tested without MongoDB or Gemini.
import { test } from "node:test";
import assert from "node:assert/strict";
import { inclusiveUtcDays, checkPlanWindow, MAX_PLAN_DAYS } from "../utils/calendar.js";

const NOW = new Date("2026-12-16T10:00:00Z");
const daysFromNow = (n) => new Date(Date.UTC(2026, 11, 16 + n, 12));

test("counts today and the deadline day (UTC)", () => {
  assert.equal(inclusiveUtcDays(daysFromNow(0), NOW), 1);
  assert.equal(inclusiveUtcDays(daysFromNow(4), NOW), 5);
  assert.equal(inclusiveUtcDays(daysFromNow(-1), NOW), 0);
});

test("ignores the time of day", () => {
  assert.equal(inclusiveUtcDays(new Date("2026-12-20T00:00:00Z"), new Date("2026-12-16T23:59:00Z")), 5);
});

test("goal 4 days away at 1.5 h/day gives 5 days and 7.5 hours", () => {
  assert.deepEqual(checkPlanWindow({ deadline: daysFromNow(4), hoursPerDay: 1.5 }, NOW), { ok: true, days: 5, availableHours: 7.5 });
});

test("deadline today is a one-day plan", () => {
  assert.deepEqual(checkPlanWindow({ deadline: daysFromNow(0), hoursPerDay: 2 }, NOW), { ok: true, days: 1, availableHours: 2 });
});

test("past deadlines and plans over 30 days are rejected", () => {
  assert.equal(checkPlanWindow({ deadline: daysFromNow(-1), hoursPerDay: 1 }, NOW).ok, false);
  assert.equal(checkPlanWindow({ deadline: daysFromNow(MAX_PLAN_DAYS - 1), hoursPerDay: 1 }, NOW).ok, true);
  assert.equal(checkPlanWindow({ deadline: daysFromNow(MAX_PLAN_DAYS), hoursPerDay: 1 }, NOW).ok, false);
  assert.equal(checkPlanWindow({ deadline: "not a date", hoursPerDay: 1 }, NOW).ok, false);
});
