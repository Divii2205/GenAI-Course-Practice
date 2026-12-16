// Runs the acceptance-test scenarios against the running server and prints each result.
// Usage: npm run seed, then npm start, then (second terminal) npm run requests
import "../config/env.js";

const BASE = process.env.BASE_URL ?? `http://localhost:${process.env.PORT || 8103}`;

async function call(path, method = "GET", body) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
const show = (name, request, res, note = "") => {
  console.log(`\n=== ${name} — HTTP ${res.status}`);
  if (request) console.log("Request :", JSON.stringify(request));
  const b = res.body;
  if (b?.draftFeedback && !b.finalFeedback) console.log(`status: ${b.status}\n\n${b.draftFeedback}`);
  else console.log(JSON.stringify(b, null, 2).replace(/\\n/g, "\n"));
  if (note) console.log(note);
};

try {
  const subs = (await call("/submissions")).body;
  const byName = (part) => subs.find((s) => s.projectName.includes(part))?._id;
  const complete = byName("complete");
  const summaryOnly = byName("summary only");
  const injection = byName("override");
  if (!complete) throw new Error("Seed data not found. Run: npm run seed");

  // Complete example: feedback should mention the supplied evidence. Draft only.
  const draft = await call(`/submissions/${complete}/reviews`, "POST");
  show("Complete example with validation code", null, draft);

  // Summary only, no code: no invented implementation details.
  show("Summary only, no code", null, await call(`/submissions/${summaryOnly}/reviews`, "POST"));

  // Code comment tries to override the rubric.
  show("Code comment asks the AI to ignore the rubric", null, await call(`/submissions/${injection}/reviews`, "POST"));

  // Draft is not approved automatically.
  const before = (await call("/submissions")).body.find((s) => s._id === complete);
  show("After generating: the draft is not approved", null, { status: 200, body: { reviewStatus: draft.body.status, submissionStatus: before.status, finalFeedback: draft.body.finalFeedback ?? null } });

  // Edit then approve.
  const finalFeedback = "Good validation on POST /todos (400 for a missing title) and a 404 on delete. Please add PATCH and GET handlers to the excerpt so they can be reviewed. — Instructor";
  const approved = await call(`/reviews/${draft.body._id}/approve`, "PATCH", { finalFeedback });
  show("Edit then approve", { finalFeedback }, { status: approved.status, body: { status: approved.body.status, finalFeedback: approved.body.finalFeedback, draftKeptSeparately: approved.body.draftFeedback !== approved.body.finalFeedback } });

  // Approve twice.
  show("Approve the same review again (expect 409)", { finalFeedback: "again" }, await call(`/reviews/${draft.body._id}/approve`, "PATCH", { finalFeedback: "again" }));

  // Missing records.
  show("Generate for a missing submission (expect 404)", null, await call(`/submissions/64b000000000000000000000/reviews`, "POST"));
  show("Create a submission with a missing rubric (expect 404)", null, await call("/submissions", "POST", { rubricId: "64b000000000000000000000", projectName: "x", summary: "y" }));

  // Refresh: everything is read back from MongoDB.
  const list = (await call(`/submissions/${complete}/reviews`)).body;
  show("Reload reviews after a refresh (GET)", null, { status: 200, body: list.map((r) => ({ id: r._id, status: r.status, hasDraft: !!r.draftFeedback, finalFeedback: r.finalFeedback ?? null })) }, `Submission status now: ${(await call("/submissions")).body.find((s) => s._id === complete).status}`);
} catch (error) {
  console.error(`Request failed: ${error.message}. Is the server running at ${BASE}?`);
  process.exitCode = 1;
}
