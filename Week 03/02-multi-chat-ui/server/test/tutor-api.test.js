// Chat API tests with a fake model that records exactly what it receives (no Gemini).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutor.prompt.js";

function fakeModel() {
  const fake = { calls: [], reply: (messages) => `answer ${messages.length}` };
  fake.llm = {
    async invoke(messages) {
      fake.calls.push(messages.map((m) => ({ ...m })));
      const out = typeof fake.reply === "function" ? fake.reply(messages) : fake.reply;
      if (out instanceof Error) throw out;
      return { text: out };
    },
  };
  return fake;
}

async function withServer(options, fn) {
  const fake = fakeModel();
  const server = createApp({ llm: fake.llm, trace: false, ...options }).listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}/api/tutor`;
  const chat = async (conversationId, prompt) => {
    const res = await fetch(`${base}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId, prompt }) });
    return { status: res.status, body: await res.json() };
  };
  const clear = async (id) => (await fetch(`${base}/conversations/${id}`, { method: "DELETE" })).status;
  try {
    await fn({ fake, chat, clear });
  } finally {
    await new Promise((r) => server.close(r));
  }
}

const roles = (messages) => messages.map((m) => m.role);

test("stateless: the model sees only the system prompt and the current question", async () => {
  await withServer({ mode: "stateless" }, async ({ fake, chat }) => {
    await chat("chat-a", "My preferred language is JavaScript.");
    await chat("chat-a", "Which language do I prefer?");
    assert.deepEqual(roles(fake.calls[1]), ["system", "user"]);
  });
});

test("map: follow-ups get system + earlier turns + the current question once, in order", async () => {
  await withServer({}, async ({ fake, chat }) => {
    const first = await chat("chat-a", "My preferred language is JavaScript.");
    assert.deepEqual(first.body, { conversationId: "chat-a", response: "answer 2" });
    await chat("chat-a", "Which language do I prefer?");
    const input = fake.calls[1];
    assert.deepEqual(roles(input), ["system", "user", "assistant", "user"]);
    assert.equal(input[0].content, TUTOR_SYSTEM_PROMPT);
    assert.equal(input[1].content, "My preferred language is JavaScript.");
    assert.equal(input[2].content, "answer 2", "the previous assistant answer is included");
    assert.equal(input.filter((m) => m.content === "Which language do I prefer?").length, 1, "current question appears once");
  });
});

test("map: chat B never receives chat A's messages", async () => {
  await withServer({}, async ({ fake, chat }) => {
    await chat("chat-a", "My preferred language is JavaScript.");
    await chat("chat-b", "My preferred language is Python.");
    await chat("chat-b", "Which language do I prefer?");
    const all = fake.calls[2].map((m) => m.content).join(" ");
    assert.match(all, /Python/);
    assert.doesNotMatch(all, /JavaScript\./);
  });
});

test("array (teaching stage): chat B wrongly receives chat A's messages", async () => {
  await withServer({ mode: "array" }, async ({ fake, chat }) => {
    await chat("chat-a", "My preferred language is JavaScript.");
    await chat("chat-b", "Which language do I prefer?");
    assert.match(fake.calls[1].map((m) => m.content).join(" "), /JavaScript/);
  });
});

test("clear A: A starts empty, B is unaffected (204)", async () => {
  await withServer({}, async ({ fake, chat, clear }) => {
    await chat("chat-a", "A1");
    await chat("chat-b", "B1");
    assert.equal(await clear("chat-a"), 204);
    await chat("chat-a", "A2");
    assert.deepEqual(roles(fake.calls[2]), ["system", "user"], "A has no previous history");
    await chat("chat-b", "B2");
    assert.deepEqual(roles(fake.calls[3]), ["system", "user", "assistant", "user"], "B kept its history");
    assert.equal(await clear("never-used"), 204, "clearing an unknown id is harmless");
    assert.equal(await clear("bad id!"), 400);
  });
});

test("model failure or empty answer: 502 and history unchanged", async () => {
  await withServer({}, async ({ fake, chat }) => {
    await chat("chat-a", "first");
    fake.reply = new Error("provider down");
    assert.equal((await chat("chat-a", "this one fails")).status, 502);
    fake.reply = "   ";
    assert.equal((await chat("chat-a", "empty answer")).status, 502);
    fake.reply = () => "ok";
    await chat("chat-a", "next");
    const contents = fake.calls.at(-1).map((m) => m.content);
    assert.deepEqual(roles(fake.calls.at(-1)), ["system", "user", "assistant", "user"], "only the one successful turn is in history");
    assert.ok(!contents.includes("this one fails") && !contents.includes("empty answer"));
  });
});

test("missing or invalid id and empty prompt: 400 with no model call", async () => {
  await withServer({}, async ({ fake, chat }) => {
    assert.equal((await chat(undefined, "hi")).status, 400);
    assert.equal((await chat("", "hi")).status, 400);
    assert.equal((await chat("has spaces", "hi")).status, 400);
    assert.equal((await chat("x".repeat(101), "hi")).status, 400);
    assert.equal((await chat("chat-a", "   ")).status, 400);
    assert.equal(fake.calls.length, 0);
    assert.equal((await chat("A_valid-ID_1", "hi")).status, 200);
  });
});

test("restart: a new app instance starts with empty Map history", async () => {
  await withServer({}, async ({ chat }) => {
    await chat("chat-a", "Remember me");
  });
  await withServer({}, async ({ fake, chat }) => {
    await chat("chat-a", "Do you remember me?");
    assert.deepEqual(roles(fake.calls[0]), ["system", "user"]);
  });
});
