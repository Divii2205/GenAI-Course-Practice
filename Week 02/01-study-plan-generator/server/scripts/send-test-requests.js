// Runs the acceptance-test scenarios against the running server and prints each result.
// Usage: npm run seed, then npm start, then (second terminal) npm run requests
import "../config/env.js";

const BASE = process.env.BASE_URL ?? `http://localhost:${process.env.PORT || 8101}`;

async function call(path, method = "GET", body) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}

const planCount = async () => (await call("/plans")).body.length;
const show = (name, request, res, note = "") => {
  console.log(`\n=== ${name} — HTTP ${res.status}`);
  if (request) console.log("Request :", JSON.stringify(request));
  const body = res.body && typeof res.body.generatedPlan === "string" && res.body.generatedPlan.length > 1200
    ? { ...res.body, generatedPlan: res.body.generatedPlan.slice(0, 1200) + "\n…(shortened for the screenshot)" }
    : res.body;
  console.log(JSON.stringify(body, null, 2).replace(/\\n/g, "\n"));
  if (note) console.log(note);
};

try {
  const goals = (await call("/goals")).body;
  const bySubject = (s) => goals.find((g) => g.subject === s)?._id;
  const react = bySubject("React");
  const today = bySubject("JavaScript revision");
  const node = bySubject("Node.js APIs");
  const past = bySubject("Old exam (past deadline)");
  const far = bySubject("Long course (40 days)");
  if (!react) throw new Error("Seed data not found. Run: npm run seed");

  // 1. Brief example: 5 inclusive days, 7.5 hours, nothing saved.
  let before = await planCount();
  const p1 = await call("/plans/preview", "POST", { goalId: react });
  show("Preview: React goal, deadline in 4 days, 1.5 h/day", { goalId: react }, p1, `Plans in database: ${before} before, ${await planCount()} after (preview saves nothing)`);

  // 2. Regenerate: still nothing saved.
  before = await planCount();
  const p2 = await call("/plans/preview", "POST", { goalId: react });
  show("Regenerate the same goal", { goalId: react }, { status: p2.status, body: { days: p2.body.days, availableHours: p2.body.availableHours, previewId: p2.body.previewId } }, `Plans in database: ${before} before, ${await planCount()} after (regenerate saves nothing)`);

  // 3. Deadline today: one-day plan.
  show("Preview: deadline today", { goalId: today }, await call("/plans/preview", "POST", { goalId: today }));

  // 4-5. Date rules: 400 before any AI call.
  show("Preview: past deadline (expect 400)", { goalId: past }, await call("/plans/preview", "POST", { goalId: past }));
  show("Preview: more than 30 days (expect 400)", { goalId: far }, await call("/plans/preview", "POST", { goalId: far }));

  // 6-7. Bad and unknown IDs.
  show("Preview: invalid ID (expect 400)", { goalId: "not-an-id" }, await call("/plans/preview", "POST", { goalId: "not-an-id" }));
  show("Preview: unknown ID (expect 404)", { goalId: "64b000000000000000000000" }, await call("/plans/preview", "POST", { goalId: "64b000000000000000000000" }));

  // 8. Confirm the latest preview: exactly one new plan.
  before = await planCount();
  const body = { goalId: react, goalVersion: p2.body.goalVersion, previewId: p2.body.previewId, generatedPlan: p2.body.generatedPlan };
  const saved = await call("/plans/confirm", "POST", body);
  show("Confirm the preview", { ...body, generatedPlan: "(the previewed plan text)" }, { status: saved.status, body: { _id: saved.body._id, goalId: saved.body.goalId, source: saved.body.source, title: saved.body.title, previewId: saved.body.previewId } }, `Plans in database: ${before} before, ${await planCount()} after`);

  // 9. Bonus: the same preview again is not saved twice.
  before = await planCount();
  const again = await call("/plans/confirm", "POST", body);
  show("Bonus: confirm the same preview again", null, { status: again.status, body: { _id: again.body._id, duplicate: again.body.duplicate } }, `Plans in database: ${before} before, ${await planCount()} after (no duplicate)`);

  // 10. Goal edited after preview: 409, then restore the goal.
  const p3 = await call("/plans/preview", "POST", { goalId: node });
  await call(`/goals/${node}`, "PATCH", { hoursPerDay: 2 });
  before = await planCount();
  const stale = await call("/plans/confirm", "POST", { goalId: node, goalVersion: p3.body.goalVersion, previewId: p3.body.previewId, generatedPlan: p3.body.generatedPlan });
  show("Confirm after the goal was edited (expect 409)", { goalId: node, goalVersion: p3.body.goalVersion }, stale, `Plans in database: ${before} before, ${await planCount()} after`);

  // 11. Blank draft: 400.
  show("Confirm a blank draft (expect 400)", { goalId: react, goalVersion: p2.body.goalVersion, generatedPlan: "   " }, await call("/plans/confirm", "POST", { goalId: react, goalVersion: p2.body.goalVersion, generatedPlan: "   " }));
} catch (error) {
  console.error(`Request failed: ${error.message}. Is the server running at ${BASE}?`);
  process.exitCode = 1;
}
