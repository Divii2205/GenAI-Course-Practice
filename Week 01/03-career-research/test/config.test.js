// Checks how settings are read (no real keys are used).
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";

const full = { GEMINI_API_KEY: "AIza-test", GEMINI_MODEL: "test-model", TAVILY_API_KEY: "tvly-test" };

test("valid settings are accepted and the default port is 3003", () => {
  const config = loadConfig(full);
  assert.equal(config.apiKey, "AIza-test");
  assert.equal(config.model, "test-model");
  assert.equal(config.port, 3003);
  assert.equal(loadConfig({ ...full, PORT: "4000" }).port, 4000);
});

test("missing values and .env.example placeholders are rejected with a clear message", () => {
  assert.throws(() => loadConfig({ ...full, GEMINI_API_KEY: "" }), /GEMINI_API_KEY/);
  assert.throws(() => loadConfig({ ...full, GEMINI_API_KEY: "your-gemini-api-key-here" }), /GEMINI_API_KEY/);
  assert.throws(() => loadConfig({ ...full, GEMINI_MODEL: undefined }), /GEMINI_MODEL/);
  assert.throws(() => loadConfig({ ...full, TAVILY_API_KEY: "your-tavily-api-key-here" }), /TAVILY_API_KEY/);
});

test("the error message never contains a key value", () => {
  try {
    loadConfig({ ...full, GEMINI_MODEL: "" });
    assert.fail("expected an error");
  } catch (error) {
    assert.ok(!error.message.includes("AIza-test"));
  }
});
