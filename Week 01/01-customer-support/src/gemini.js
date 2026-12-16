import { GoogleGenAI } from "@google/genai";
import { SYSTEM_INSTRUCTION, buildUserPrompt } from "./prompt.js";

/**
 * Model fallback.
 *
 * The free Gemini tier gives each model its own small daily quota and models are
 * sometimes busy. We keep an ordered list of models (GEMINI_MODEL first, then
 * GEMINI_FALLBACK_MODELS). When a model is busy or out of quota, the next one is used.
 * Any other error (bad key, bad request) is NOT hidden: it is thrown at once.
 */

const errorText = (error) => `${error?.message ?? ""} ${error?.status ?? ""} ${error?.code ?? ""}`;

/** The model ran out of its daily quota: skip it until the server restarts. */
export function isDailyQuotaError(error) {
  return /per ?day|PerDay/i.test(errorText(error));
}

/** The model name does not exist (any more) for this key: skip it for good. */
export function isModelNotFound(error) {
  const status = Number(error?.status ?? error?.code);
  return status === 404 || /models\/\S+ is not found|is not supported for generateContent/i.test(errorText(error));
}

/** The model is busy or rate-limited right now (429, 500, 503): try the next model. */
export function isTemporaryError(error) {
  const status = Number(error?.status ?? error?.code);
  if ([429, 500, 503].includes(status)) return true;
  return /UNAVAILABLE|RESOURCE_EXHAUSTED|quota|high demand|overloaded/i.test(errorText(error));
}

/** Rejects with a "busy" (503) error if the call takes longer than `ms`, and aborts it. */
export function withTimeout(start, ms) {
  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(Object.assign(new Error(`No reply within ${ms / 1000}s (model busy)`), { status: 503 }));
    }, ms);
  });
  return Promise.race([start(controller.signal), timeout]).finally(() => clearTimeout(timer));
}

/**
 * Tries `call(modelName, signal)` with each model in order and returns the first answer.
 * Models whose daily quota is used up are remembered in `exhausted` and skipped.
 * A model that does not answer within `timeoutMs` counts as busy.
 */
export async function withModelFallback(models, call, exhausted = new Set(), timeoutMs = 60000) {
  let lastError;
  for (const model of models) {
    if (exhausted.has(model)) continue;
    try {
      const result = await withTimeout((signal) => call(model, signal), timeoutMs);
      console.log(`[support] reply from ${model}`);
      return result;
    } catch (error) {
      const notFound = isModelNotFound(error);
      if (!notFound && !isTemporaryError(error)) throw error;
      if (notFound || isDailyQuotaError(error)) exhausted.add(model);
      const reason = notFound
        ? "model not found"
        : isDailyQuotaError(error)
          ? "daily quota used up"
          : /No reply within/.test(error.message)
            ? "no reply in time"
            : "busy";
      console.warn(`[support] ${model} unavailable (${reason}), trying the next model`);
      lastError = error;
    }
  }
  throw lastError ?? new Error("All configured Gemini models are out of quota for today.");
}

/**
 * Creates ONE reusable Gemini client and returns a function that drafts a reply.
 * The client is created once at startup, not per request.
 */
export function createReplyGenerator({ apiKey, models }) {
  // v1beta also serves preview models, which are useful as backups.
  const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  const exhausted = new Set();

  return async function generateReply({ customerName, complaint, tone }) {
    const response = await withModelFallback(
      models,
      (model, signal) =>
        ai.models.generateContent({
          model,
          contents: buildUserPrompt({ customerName, complaint, tone }),
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            temperature: 0.4,
            abortSignal: signal,
          },
        }),
      exhausted
    );

    // Only the generated text is used — never the whole SDK response object.
    return typeof response.text === "string" ? response.text.trim() : "";
  };
}
