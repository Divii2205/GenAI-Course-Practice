// Runs the acceptance-test scenarios against the running server (Map mode) and prints each result.
// Usage: npm start, then (second terminal) npm run requests
import "../config/env.js";

const BASE = process.env.BASE_URL ?? `http://localhost:${process.env.PORT || 8202}`;
const run = Date.now().toString(36); // fresh ids for every run
const A = `chat-a-${run}`;
const B = `chat-b-${run}`;

async function chat(conversationId, prompt) {
  const res = await fetch(`${BASE}/api/tutor/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conversationId, prompt }),
  });
  return { status: res.status, body: await res.json() };
}
const show = (name, request, res) => {
  console.log(`\n=== ${name} — HTTP ${res.status}`);
  if (request) console.log("Request :", JSON.stringify(request));
  console.log(res.body?.response ?? JSON.stringify(res.body ?? null, null, 2));
};
const say = async (name, id, prompt) => show(name, { conversationId: id, prompt }, await chat(id, prompt));

try {
  await say("Chat A: state a preference", A, "My preferred language is JavaScript.");
  await say("Chat A: recall it", A, "Which language do I prefer? Answer in one word.");
  await say("Chat B: state a different preference", B, "My preferred language is Python.");
  await say("Chat B: recall it (must not say JavaScript)", B, "Which language do I prefer? Answer in one word.");
  await say("Chat A: ask for an example", A, "Show me a very small JavaScript closure example.");
  await say("Chat A: simplify the previous example", A, "Please simplify the previous example even more.");

  const del = await fetch(`${BASE}/api/tutor/conversations/${A}`, { method: "DELETE" });
  show("Clear chat A", { method: "DELETE", path: `/api/tutor/conversations/${A}` }, { status: del.status, body: null });

  await say("Chat A after clearing: history is empty", A, "Which language do I prefer? If you were not told, say so.");
  await say("Chat B after clearing A: unaffected", B, "Which language do I prefer? Answer in one word.");
  show("Missing conversation id (expect 400)", { prompt: "hi" }, await chat(undefined, "hi"));
  show("Empty prompt (expect 400)", { conversationId: B, prompt: "   " }, await chat(B, "   "));
} catch (error) {
  console.error(`Request failed: ${error.message}. Is the server running at ${BASE}?`);
  process.exitCode = 1;
}
