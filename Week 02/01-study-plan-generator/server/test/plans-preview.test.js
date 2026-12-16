// Preview / confirm flow against a real in-memory MongoDB, with a fake planner (no Gemini).
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../app.js";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";

const NOW = new Date("2026-12-16T10:00:00Z");
const daysFromNow = (n) => new Date(Date.UTC(2026, 11, 16 + n));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let mongo, server, base;
// The fake planner records each call and returns whatever `reply` says.
const planner = { calls: [], reply: "Day 1: Hooks (1.5 h)\nDay 2: ..." };
async function fakePlanner(goal, days) {
  planner.calls.push({ subject: goal.subject, days });
  if (planner.reply instanceof Error) throw planner.reply;
  return planner.reply;
}

before(async () => {
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 30000 } });
  await mongoose.connect(mongo.getUri(), { dbName: "test" });
  await StudyPlan.init(); // build the unique previewId index
  server = createApp({ planner: fakePlanner, now: () => NOW }).listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await StudyPlan.deleteMany({});
  await StudyGoal.deleteMany({});
  planner.calls = [];
  planner.reply = "Day 1: Hooks (1.5 h)\nDay 2: Routing (1.5 h)";
});

const call = async (path, method, body) => {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
};
const makeGoal = (deadlineDays, extra = {}) =>
  StudyGoal.create({ subject: "React", topics: ["Hooks", "Routing", "Redux"], deadline: daysFromNow(deadlineDays), hoursPerDay: 1.5, proficiency: "Beginner", ...extra });
const preview = (goalId) => call("/plans/preview", "POST", { goalId });

test("goal 4 days away: 5 days, 7.5 hours, and preview saves nothing", async () => {
  const goal = await makeGoal(4);
  const res = await preview(String(goal._id));
  assert.equal(res.status, 200);
  assert.equal(res.body.days, 5);
  assert.equal(res.body.availableHours, 7.5);
  assert.equal(res.body.goalVersion, goal.updatedAt.toISOString());
  assert.match(res.body.previewId, /^[0-9a-f-]{36}$/);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("preview and regenerate never create StudyPlan documents", async () => {
  const goal = await makeGoal(4);
  await preview(String(goal._id));
  await preview(String(goal._id));
  assert.equal(planner.calls.length, 2);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("deadline today gives a one-day plan", async () => {
  const goal = await makeGoal(0);
  const res = await preview(String(goal._id));
  assert.equal(res.status, 200);
  assert.equal(res.body.days, 1);
  assert.equal(res.body.availableHours, 1.5);
});

test("past deadline or more than 30 days: 400 and no model call", async () => {
  const past = await makeGoal(-1);
  const far = await makeGoal(40);
  assert.equal((await preview(String(past._id))).status, 400);
  assert.equal((await preview(String(far._id))).status, 400);
  assert.equal(planner.calls.length, 0);
});

test("invalid ID is 400, unknown ID is 404, both without a model call", async () => {
  assert.equal((await preview("not-an-id")).status, 400);
  assert.equal((await call("/plans/preview", "POST", {})).status, 400);
  assert.equal((await preview(new mongoose.Types.ObjectId().toString())).status, 404);
  assert.equal(planner.calls.length, 0);
});

test("empty or failed model answer: 502 and no saved plan", async () => {
  const goal = await makeGoal(4);
  planner.reply = "   ";
  assert.equal((await preview(String(goal._id))).status, 502);
  planner.reply = new Error("quota exceeded");
  assert.equal((await preview(String(goal._id))).status, 502);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm saves one AI plan with the right goalId and never calls the model", async () => {
  const goal = await makeGoal(4);
  const p = (await preview(String(goal._id))).body;
  const callsBefore = planner.calls.length;
  const res = await call("/plans/confirm", "POST", { goalId: p.goalId, goalVersion: p.goalVersion, generatedPlan: p.generatedPlan, previewId: p.previewId });
  assert.equal(res.status, 201);
  assert.equal(res.body.source, "ai");
  assert.equal(res.body.goalId, String(goal._id));
  assert.equal(res.body.generatedPlan, p.generatedPlan);
  assert.equal(await StudyPlan.countDocuments(), 1);
  assert.equal(planner.calls.length, callsBefore);
});

test("the student's edited draft is what gets saved", async () => {
  const goal = await makeGoal(4);
  const p = (await preview(String(goal._id))).body;
  const edited = p.generatedPlan + "\nDay 5: Extra revision";
  const res = await call("/plans/confirm", "POST", { goalId: p.goalId, goalVersion: p.goalVersion, generatedPlan: edited });
  assert.equal(res.status, 201);
  assert.equal(res.body.generatedPlan, edited);
});

test("goal edited after preview: 409 and nothing saved", async () => {
  const goal = await makeGoal(4);
  const p = (await preview(String(goal._id))).body;
  await wait(5);
  assert.equal((await call(`/goals/${p.goalId}`, "PATCH", { hoursPerDay: 3 })).status, 200);
  const res = await call("/plans/confirm", "POST", { goalId: p.goalId, goalVersion: p.goalVersion, generatedPlan: p.generatedPlan });
  assert.equal(res.status, 409);
  assert.match(res.body.error, /new preview/);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm rejects blank, too long or unversioned drafts with 400", async () => {
  const goal = await makeGoal(4);
  const p = (await preview(String(goal._id))).body;
  const base = { goalId: p.goalId, goalVersion: p.goalVersion };
  assert.equal((await call("/plans/confirm", "POST", { ...base, generatedPlan: "   " })).status, 400);
  assert.equal((await call("/plans/confirm", "POST", { ...base, generatedPlan: "x".repeat(50001) })).status, 400);
  assert.equal((await call("/plans/confirm", "POST", { goalId: p.goalId, generatedPlan: "ok" })).status, 400);
  assert.equal((await call("/plans/confirm", "POST", { ...base, generatedPlan: "ok", previewId: "abc" })).status, 400);
  assert.equal((await call("/plans/confirm", "POST", { ...base, goalId: new mongoose.Types.ObjectId().toString(), generatedPlan: "ok" })).status, 404);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("bonus: confirming the same preview twice saves only one plan", async () => {
  const goal = await makeGoal(4);
  const p = (await preview(String(goal._id))).body;
  const body = { goalId: p.goalId, goalVersion: p.goalVersion, generatedPlan: p.generatedPlan, previewId: p.previewId };
  const [a, b] = await Promise.all([call("/plans/confirm", "POST", body), call("/plans/confirm", "POST", body)]);
  assert.deepEqual([a.status, b.status].sort(), [200, 201]);
  const again = await call("/plans/confirm", "POST", body);
  assert.equal(again.status, 200);
  assert.equal(again.body.duplicate, true);
  assert.equal(await StudyPlan.countDocuments(), 1);
});

test("database unavailable: controlled 500, not a false success", async () => {
  const goal = await makeGoal(4);
  const id = String(goal._id);
  mongoose.set("bufferTimeoutMS", 300);
  await mongoose.disconnect();
  try {
    const res = await preview(id);
    assert.equal(res.status, 500);
    assert.equal(planner.calls.length, 0);
  } finally {
    await mongoose.connect(mongo.getUri(), { dbName: "test" });
    mongoose.set("bufferTimeoutMS", 10000);
  }
});
