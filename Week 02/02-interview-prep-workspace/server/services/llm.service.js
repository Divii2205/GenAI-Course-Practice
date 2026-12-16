import "../config/env.js";
import { readValue, geminiModels } from "../config/env.js";
import { createModelPool } from "./models.js";

/**
 * Reusable LangChain invocation layer.
 * One model pool for the whole app (GEMINI_MODEL first, backups after), created on
 * first use so tests can import the app without a key. Returns only the final text.
 */
let pool;

function getPool() {
  if (!pool) {
    const apiKey = readValue(process.env.GEMINI_API_KEY);
    const models = geminiModels();
    if (!apiKey || models.length === 0) throw new Error("Set GEMINI_API_KEY and GEMINI_MODEL in .env");
    pool = createModelPool({ apiKey, models, temperature: 0.3, tag: "llm" });
  }
  return pool;
}

export const geminiLlm = { invoke: (messages) => getPool().invoke(messages) };

/** Sends system + user messages and returns the trimmed text (never provider metadata). */
export async function askModel(llm, systemPrompt, userMessage) {
  const result = await llm.invoke([
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage },
  ]);
  const text = typeof result?.text === "string" ? result.text : typeof result?.content === "string" ? result.content : "";
  return text.trim();
}
