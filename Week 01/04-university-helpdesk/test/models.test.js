// Checks the model fallback (busy or out-of-quota models) without any network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createAgent } from "langchain";
import { ScriptedChatModel } from "./helpers/scripted-model.js";
import { createModelPool, isDailyQuotaError, isBusyOrQuotaError } from "../src/models.js";

const busy = () => Object.assign(new Error("This model is currently experiencing high demand"), { status: 503 });
const dailyQuota = () => new Error("[429] Generate content requests per day limit exceeded on Free Tier");

// A stand-in chat model: replies, or throws the given error.
const fakeModel = (name, behaviour) => ({
  calls: 0,
  async invoke() {
    this.calls += 1;
    if (behaviour instanceof Error) throw behaviour;
    return `reply from ${name}`;
  },
});

function poolWith(behaviours) {
  const fakes = {};
  const pool = createModelPool({
    models: Object.keys(behaviours),
    createModel: (name) => (fakes[name] = fakeModel(name, behaviours[name])),
  });
  return { pool, fakes };
}

test("the first model is used when it works", async () => {
  const { pool, fakes } = poolWith({ a: "ok", b: "ok" });
  assert.equal(await pool.invoke([]), "reply from a");
  assert.equal(fakes.b.calls, 0);
});

test("a busy model is skipped and the next model answers", async () => {
  const { pool } = poolWith({ a: busy(), b: "ok" });
  assert.equal(await pool.invoke([]), "reply from b");
});

test("a model with no daily quota left is skipped on later calls", async () => {
  const { pool, fakes } = poolWith({ a: dailyQuota(), b: "ok" });
  await pool.invoke([]);
  await pool.invoke([]);
  assert.equal(fakes.a.calls, 1);
  assert.equal(fakes.b.calls, 2);
  assert.deepEqual(pool.exhaustedModels(), ["a"]);
});

test("a model name that does not exist is skipped for good", async () => {
  const { pool, fakes } = poolWith({ old: Object.assign(new Error("models/old is not found for API version v1beta"), { status: 404 }), b: "ok" });
  assert.equal(await pool.invoke([]), "reply from b");
  await pool.invoke([]);
  assert.equal(fakes.old.calls, 1);
});

test("a model that does not reply in time counts as busy", async () => {
  const slow = { invoke: () => new Promise(() => {}) };
  const fast = { invoke: async () => "fast reply" };
  const pool = createModelPool({ models: ["slow", "fast"], timeoutMs: 20, createModel: (n) => (n === "slow" ? slow : fast) });
  assert.equal(await pool.invoke([]), "fast reply");
});

test("other errors are not hidden, and the last error is thrown when all models fail", async () => {
  const { pool, fakes } = poolWith({ a: new Error("API key not valid"), b: "ok" });
  await assert.rejects(() => pool.invoke([]), /API key not valid/);
  assert.equal(fakes.b.calls, 0);

  const allBusy = poolWith({ a: busy(), b: busy() }).pool;
  await assert.rejects(() => allBusy.invoke([]), /high demand/);
  assert.equal(isDailyQuotaError(dailyQuota()), true);
  assert.equal(isBusyOrQuotaError(busy()), true);
  assert.equal(isBusyOrQuotaError(new Error("Invalid argument")), false);
});

test("inside an agent, a busy model is skipped and a backup model answers", async () => {
  const busyModel = new ScriptedChatModel([busy()]);
  const backupModel = new ScriptedChatModel(["Answer from the backup model."]);
  const pool = createModelPool({
    models: ["main-model", "backup-model"],
    createModel: (name) => (name === "main-model" ? busyModel : backupModel),
  });
  const agent = createAgent({ model: pool.primary, tools: [], middleware: [pool.middleware()] });
  const result = await agent.invoke({ messages: [{ role: "user", content: "hi" }] });
  assert.equal(result.messages.at(-1).text, "Answer from the backup model.");
  assert.equal(busyModel.received.length, 1);
  assert.equal(backupModel.received.length, 1);
});
