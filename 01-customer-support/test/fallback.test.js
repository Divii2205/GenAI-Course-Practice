// Checks the model fallback for busy or out-of-quota Gemini models (no network needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { withModelFallback, isTemporaryError, isDailyQuotaError } from "../src/gemini.js";

const busy = () => Object.assign(new Error("This model is currently experiencing high demand"), { status: 503 });
const dailyQuota = () =>
  Object.assign(new Error("Generate content requests per day limit exceeded on Free Tier"), { status: 429 });

test("a busy model is skipped and the next model answers", async () => {
  const tried = [];
  const result = await withModelFallback(["a", "b", "c"], async (model) => {
    tried.push(model);
    if (model === "a") throw busy();
    return `answer from ${model}`;
  });
  assert.equal(result, "answer from b");
  assert.deepEqual(tried, ["a", "b"]);
});

test("a model with no daily quota left is remembered and skipped next time", async () => {
  const exhausted = new Set();
  const tried = [];
  const call = async (model) => {
    tried.push(model);
    if (model === "a") throw dailyQuota();
    return model;
  };
  await withModelFallback(["a", "b"], call, exhausted);
  await withModelFallback(["a", "b"], call, exhausted);
  assert.deepEqual(tried, ["a", "b", "b"]);
  assert.ok(exhausted.has("a"));
});

test("other errors (like a bad key) are not hidden by the fallback", async () => {
  const tried = [];
  await assert.rejects(
    () =>
      withModelFallback(["a", "b"], async (model) => {
        tried.push(model);
        throw Object.assign(new Error("API key not valid"), { status: 400 });
      }),
    /API key not valid/
  );
  assert.deepEqual(tried, ["a"]);
});

test("a model name that does not exist is skipped for good", async () => {
  const exhausted = new Set();
  const result = await withModelFallback(
    ["old-model", "b"],
    async (model) => {
      if (model === "old-model") throw Object.assign(new Error("models/old-model is not found for API version v1"), { status: 404 });
      return model;
    },
    exhausted
  );
  assert.equal(result, "b");
  assert.ok(exhausted.has("old-model"));
});

test("a model that does not reply in time counts as busy", async () => {
  const result = await withModelFallback(
    ["slow", "fast"],
    (model) => (model === "slow" ? new Promise(() => {}) : Promise.resolve("fast reply")),
    new Set(),
    20
  );
  assert.equal(result, "fast reply");
});

test("when every model fails, the last error is thrown", async () => {
  await assert.rejects(() => withModelFallback(["a", "b"], async () => { throw busy(); }), /high demand/);
  assert.equal(isTemporaryError({ message: "RESOURCE_EXHAUSTED" }), true);
  assert.equal(isDailyQuotaError(dailyQuota()), true);
  assert.equal(isDailyQuotaError(busy()), false);
});
