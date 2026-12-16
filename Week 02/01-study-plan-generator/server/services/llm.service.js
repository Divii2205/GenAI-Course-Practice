import "../config/env.js";
import { readValue, geminiModels } from "../config/env.js";
import { createModelPool } from "./models.js";

/**
 * One reusable LangChain Gemini model for the whole app.
 * GEMINI_MODEL is tried first, then GEMINI_FALLBACK_MODELS when a model is busy
 * or out of its free daily quota (see models.js). Created on first use, so
 * tests can import the app without an API key.
 */
let pool;

function getPool() {
  if (!pool) {
    const apiKey = readValue(process.env.GEMINI_API_KEY);
    const models = geminiModels();
    if (!apiKey || models.length === 0) throw new Error("Set GEMINI_API_KEY and GEMINI_MODEL in .env");
    pool = createModelPool({ apiKey, models, temperature: 0.2, tag: "llm" });
  }
  return pool;
}

export const llm = {
  invoke: (messages, options) => getPool().invoke(messages, options),
};
