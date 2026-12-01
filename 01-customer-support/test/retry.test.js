// Checks the retry helper for temporary Gemini errors (no network needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { withRetry, isTemporaryError } from "../src/gemini.js";

const noWait = { delaysMs: [1, 1, 1], sleep: async () => {} };

test("temporary errors (503, 429) are retried until the call works", async () => {
  let calls = 0;
  const result = await withRetry(async () => {
    calls += 1;
    if (calls < 3) throw Object.assign(new Error("The model is overloaded"), { status: 503 });
    return "ok";
  }, noWait);
  assert.equal(result, "ok");
  assert.equal(calls, 3);
});

test("other errors (like a bad key) are not retried", async () => {
  let calls = 0;
  await assert.rejects(() =>
    withRetry(async () => {
      calls += 1;
      throw Object.assign(new Error("API key not valid"), { status: 400 });
    }, noWait)
  );
  assert.equal(calls, 1);
});

test("a used-up daily quota is not retried", async () => {
  let calls = 0;
  await assert.rejects(() =>
    withRetry(async () => {
      calls += 1;
      throw Object.assign(new Error("Generate content requests per day limit exceeded on Free Tier"), { status: 429 });
    }, noWait)
  );
  assert.equal(calls, 1);
});

test("gives up after the last retry", async () => {
  let calls = 0;
  await assert.rejects(() =>
    withRetry(async () => {
      calls += 1;
      throw Object.assign(new Error("busy"), { status: 503 });
    }, noWait)
  );
  assert.equal(calls, 4);
  assert.equal(isTemporaryError({ message: "RESOURCE_EXHAUSTED" }), true);
});
