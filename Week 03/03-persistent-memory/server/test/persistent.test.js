// Persistent history against a real in-memory MongoDB, with a fake model that records its input.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../app.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

let mongo;
const fake = { calls: [], reply: (m) => `answer ${m.length}` };
const llm = {
  async invoke(messages) {
    fake.calls.push(messages.map((m) => ({ ...m })));
    const out = typeof fake.reply === "function" ? fake.reply(messages) : fake.reply;
    if (out instanceof Error) throw out;
    return { text: out };
  },
};

before(async () => {
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 30000 } });
  await mongoose.connect(mongo.getUri(), { dbName: "test" });
  await Message.init();
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
beforeEach(async () => {
  await Promise.all([Message.deleteMany({}), Conversation.deleteMany({})]);
  fake.calls = [];
  fake.reply = (m) => `answer ${m.length}`;
});

/** Starts a fresh app instance (a "server process") on the same database. */
async function startServer() {
  const server = createApp({ llm, trace: false }).listen(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const json = async (res) => ({ status: res.status, body: res.status === 204 ? null : await res.json() });
  return {
    chat: async (conversationId, prompt) =>
      json(await fetch(`${base}/tutor/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId, prompt }) })),
    get: async (path) => json(await fetch(base + path)),
    stop: () => new Promise((r) => server.close(r)),
  };
}
const roles = (m) => m.map((x) => x.role);

test("fresh id, first successful turn: one conversation and two messages", async () => {
  const s = await startServer();
  const res = await s.chat("chat-1", "I am learning closures.");
  assert.deepEqual(res.body, { conversationId: "chat-1", response: "answer 2" });
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(await Message.countDocuments({ conversationId: "chat-1" }), 2);
  assert.equal((await Conversation.findById("chat-1")).title, "I am learning closures.");
  await s.stop();
});

test("second turn: same metadata (title kept), four messages, history sent to the model", async () => {
  const s = await startServer();
  await s.chat("chat-1", "First question");
  const created = (await Conversation.findById("chat-1").lean()).createdAt;
  await s.chat("chat-1", "Second question");
  const conv = await Conversation.findById("chat-1").lean();
  assert.equal(conv.title, "First question");
  assert.equal(conv.createdAt.getTime(), created.getTime());
  assert.equal(await Message.countDocuments({ conversationId: "chat-1" }), 4);
  assert.deepEqual(roles(fake.calls[1]), ["system", "user", "assistant", "user"]);
  assert.equal(fake.calls[1].filter((m) => m.content === "Second question").length, 1, "current prompt once");
  await s.stop();
});

test("restart the backend and reuse the id: stored history still informs the model", async () => {
  const first = await startServer();
  await first.chat("chat-1", "My preferred language is JavaScript.");
  await first.stop(); // "restart"
  const second = await startServer();
  await second.chat("chat-1", "Which language do I prefer?");
  const input = fake.calls.at(-1);
  assert.deepEqual(roles(input), ["system", "user", "assistant", "user"]);
  assert.equal(input[1].content, "My preferred language is JavaScript.");
  await second.stop();
});

test("a different id gets none of the first conversation's messages", async () => {
  const s = await startServer();
  await s.chat("chat-1", "Secret topic: Python decorators");
  await s.chat("chat-2", "What was my topic?");
  assert.deepEqual(roles(fake.calls[1]), ["system", "user"]);
  assert.doesNotMatch(JSON.stringify(fake.calls[1]), /decorators/);
  await s.stop();
});

test("list conversations: titles, latest activity first, no model call", async () => {
  const s = await startServer();
  await s.chat("older", "Older chat");
  await s.chat("newer", "Newer chat");
  await s.chat("older", "Older chat gets a new message"); // now the most recent
  const calls = fake.calls.length;
  const res = await s.get("/conversations");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.map((c) => [c.id, c.title]), [["older", "Older chat"], ["newer", "Newer chat"]]);
  assert.ok(res.body[0].updatedAt);
  assert.equal(fake.calls.length, calls);
  await s.stop();
});

test("read messages: chronological order; unknown id 404; invalid id 400", async () => {
  const s = await startServer();
  await s.chat("chat-1", "Q1");
  await s.chat("chat-1", "Q2");
  const res = await s.get("/conversations/chat-1/messages");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    conversationId: "chat-1",
    messages: [
      { role: "user", content: "Q1" },
      { role: "assistant", content: "answer 2" },
      { role: "user", content: "Q2" },
      { role: "assistant", content: "answer 4" },
    ],
  });
  assert.equal((await s.get("/conversations/unknown-id/messages")).status, 404);
  assert.equal((await s.get("/conversations/bad%20id/messages")).status, 400);
  await s.stop();
});

test("equal timestamps: _id decides the order", async () => {
  const same = new Date("2026-12-16T10:00:00Z");
  await Conversation.create({ _id: "tie", title: "tie" });
  await Message.insertMany([
    { conversationId: "tie", role: "user", content: "first", createdAt: same },
    { conversationId: "tie", role: "assistant", content: "second", createdAt: same },
  ]);
  const s = await startServer();
  assert.deepEqual((await s.get("/conversations/tie/messages")).body.messages.map((m) => m.content), ["first", "second"]);
  await s.stop();
});

test("provider failure: 502 and no new documents", async () => {
  const s = await startServer();
  await s.chat("chat-1", "ok turn");
  fake.reply = new Error("provider down");
  assert.equal((await s.chat("chat-1", "fails")).status, 502);
  fake.reply = "";
  assert.equal((await s.chat("chat-new", "empty")).status, 502);
  assert.equal(await Message.countDocuments(), 2);
  assert.equal(await Conversation.countDocuments(), 1);
  await s.stop();
});

test("title is the first prompt cut to 100 characters; validation errors are 400", async () => {
  const s = await startServer();
  await s.chat("long", "x".repeat(150));
  assert.equal((await Conversation.findById("long")).title.length, 100);
  assert.equal((await s.chat("bad id", "hi")).status, 400);
  assert.equal((await s.chat("ok", "  ")).status, 400);
  await s.stop();
});

test("database unavailable: controlled 500, never a false success", async () => {
  const s = await startServer();
  mongoose.set("bufferTimeoutMS", 300);
  await mongoose.disconnect();
  try {
    const res = await s.chat("chat-1", "hello");
    assert.equal(res.status, 500);
    assert.match(res.body.error, /not saved/);
    assert.equal((await s.get("/conversations")).status, 500);
  } finally {
    await mongoose.connect(mongo.getUri(), { dbName: "test" });
    mongoose.set("bufferTimeoutMS", 10000);
    await s.stop();
  }
});
