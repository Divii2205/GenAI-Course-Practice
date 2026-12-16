// Runs the acceptance-test scenarios against the running server and prints each result.
// Usage: npm start, then (second terminal) npm run requests
// After restarting the server, check memory survived:  RESTART_ID=<id printed below> npm run requests
//   (PowerShell: $env:RESTART_ID="<id>"; npm run requests)
import "../config/env.js";

const BASE = process.env.BASE_URL ?? `http://localhost:${process.env.PORT || 8203}`;

async function call(path, method = "GET", body) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}
const chat = (conversationId, prompt) => call("/tutor/chat", "POST", { conversationId, prompt });
const count = async (id) => (await call(`/conversations/${id}/messages`)).body?.messages?.length ?? 0;
const show = (name, request, res, note = "") => {
  console.log(`\n=== ${name} — HTTP ${res.status}`);
  if (request) console.log("Request :", JSON.stringify(request));
  console.log(res.body?.response ?? JSON.stringify(res.body, null, 2));
  if (note) console.log(note);
};

try {
  const restartId = process.env.RESTART_ID;
  if (restartId) {
    const prompt = "Which language do I prefer? Answer in one word.";
    show("After a server restart: same id, history comes from MongoDB", { conversationId: restartId, prompt }, await chat(restartId, prompt), `Message documents for ${restartId}: ${await count(restartId)}`);
  } else {
    const run = Date.now().toString(36);
    const A = `persist-a-${run}`;
    const B = `persist-b-${run}`;

    const p1 = "My preferred language is JavaScript. Just reply OK.";
    show("Fresh id, first turn", { conversationId: A, prompt: p1 }, await chat(A, p1), `Message documents for ${A}: ${await count(A)} (expect 2)`);

    const p2 = "Which language do I prefer? Answer in one word.";
    show("Second turn, same id", { conversationId: A, prompt: p2 }, await chat(A, p2), `Message documents for ${A}: ${await count(A)} (expect 4)`);

    const p3 = "Which language do I prefer? If you were not told, say so.";
    show("Different id: no messages from the first conversation", { conversationId: B, prompt: p3 }, await chat(B, p3));

    const list = await call("/conversations");
    show("List conversations (latest first)", null, { status: list.status, body: list.body.slice(0, 5) });
    show("Read an existing conversation", null, await call(`/conversations/${A}/messages`));
    show("Read an unknown conversation (expect 404)", null, await call(`/conversations/does-not-exist-${run}/messages`));
    show("Invalid id (expect 400)", { conversationId: "bad id", prompt: "hi" }, await chat("bad id", "hi"));

    console.log(`\nRestart the server now, then run:  RESTART_ID=${A} npm run requests`);
  }
} catch (error) {
  console.error(`Request failed: ${error.message}. Is the server running at ${BASE}?`);
  process.exitCode = 1;
}
