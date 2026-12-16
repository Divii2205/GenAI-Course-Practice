import "../config/env.js";
import { readValue, geminiModels } from "../config/env.js";
import { createModelPool } from "./models.js";

/**
 * The existing LangChain Gemini model, shared by the whole app (GEMINI_MODEL first, then
 * backups when a model is busy or out of free quota). Created on first use so tests can
 * import the app without a key.
 */
let pool;

export const geminiLlm = {
  invoke(messages) {
    if (!pool) {
      const apiKey = readValue(process.env.GEMINI_API_KEY);
      const models = geminiModels();
      if (!apiKey || models.length === 0) throw new Error("Set GEMINI_API_KEY and GEMINI_MODEL in .env");
      pool = createModelPool({ apiKey, models, temperature: 0.3, tag: "llm" });
    }
    return pool.invoke(messages);
  },
};
