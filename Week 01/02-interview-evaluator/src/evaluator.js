import { buildEvaluationMessages } from "./prompt.js";
import { createModelPool } from "./models.js";

const EXPECTED_LABELS = ["Score:", "Verdict:", "Strengths:", "Missing concepts:", "Improved answer:", "Follow-up:"];

/** Pulls the plain text out of an AIMessage (content can be a string or an array of parts). */
export function extractText(message) {
  if (!message) return "";
  if (typeof message.text === "string") return message.text.trim();
  if (typeof message.content === "string") return message.content.trim();
  return "";
}

/** Light format check used for logging; the AI wording itself is not deterministic. */
export function checkFormat(text) {
  const missing = EXPECTED_LABELS.filter((label) => !text.includes(label));
  const match = text.match(/Score:\s*(\d+)\s*\/\s*10/);
  const score = match ? Number(match[1]) : undefined;
  const scoreInRange = score !== undefined && score >= 0 && score <= 10;
  return { missing, score, scoreInRange };
}

/** Creates the evaluation service around an injected chat model (makes testing easy). */
export function createEvaluator(llm) {
  return async function evaluate(input) {
    const message = await llm.invoke(buildEvaluationMessages(input));
    const text = extractText(message);

    const format = checkFormat(text);
    if (text && (format.missing.length > 0 || !format.scoreInRange)) {
      console.warn("[interview] Model output did not fully match the expected format:", format);
    }
    return text;
  };
}

/**
 * Creates the reusable LangChain Gemini chat model(s), once at start-up.
 * The result has the same invoke() as a chat model, but moves on to a backup model
 * when one is busy or out of quota (see models.js).
 */
export function createChatModel({ apiKey, models }) {
  // Low temperature reduces (but does not remove) variation between gradings.
  return createModelPool({ apiKey, models, temperature: 0.2, tag: "interview" });
}
