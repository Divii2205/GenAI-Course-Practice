import { GoogleGenAI } from "@google/genai";
import { SYSTEM_INSTRUCTION, buildUserPrompt } from "./prompt.js";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * True for short-lived Gemini errors that are worth trying again:
 * per-minute rate limits (429), server errors (500) and "model is busy" (503).
 * A daily quota that has run out is NOT temporary, so it is not retried.
 */
export function isTemporaryError(error) {
  const message = String(error?.message ?? "");
  if (/per ?day|PerDay/i.test(message)) return false;
  const status = Number(error?.status ?? error?.code);
  if ([429, 500, 503].includes(status)) return true;
  return /UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded/i.test(message);
}

/**
 * Runs a Gemini call and retries it a few times on temporary errors,
 * waiting a little longer each time. Other errors are thrown straight away.
 */
export async function withRetry(call, { delaysMs = [1000, 3000, 6000], sleep = wait } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await call();
    } catch (error) {
      if (attempt >= delaysMs.length || !isTemporaryError(error)) throw error;
      console.warn(`[support] Gemini is busy (attempt ${attempt + 1}); retrying in ${delaysMs[attempt] / 1000}s...`);
      await sleep(delaysMs[attempt]);
    }
  }
}

/**
 * Creates ONE reusable Gemini client and returns a function that drafts a reply.
 * The client is created once at startup, not per request.
 */
export function createReplyGenerator({ apiKey, model }) {
  const ai = new GoogleGenAI({ apiKey });

  return async function generateReply({ customerName, complaint, tone }) {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: buildUserPrompt({ customerName, complaint, tone }),
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.4,
        },
      })
    );

    // Only the generated text is used — never the whole SDK response object.
    return typeof response.text === "string" ? response.text.trim() : "";
  };
}
