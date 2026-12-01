import { ChatGoogle } from "@langchain/google";
import { createMiddleware } from "langchain";

/**
 * Model fallback.
 *
 * The free Gemini tier gives each model its own small daily quota and models are
 * sometimes busy. We keep an ordered list of models (GEMINI_MODEL first, then
 * GEMINI_FALLBACK_MODELS). When a model is busy or out of quota, the next one is used.
 * Any other error (bad key, bad request, bug) is NOT hidden: it is thrown at once.
 */

const errorText = (error) => `${error?.message ?? ""} ${error?.status ?? ""} ${error?.code ?? ""}`;

/** The model ran out of its daily quota: skip it until the server restarts. */
export function isDailyQuotaError(error) {
  return /per ?day|PerDay/i.test(errorText(error));
}

/** The model name does not exist (any more) for this key: skip it for good. */
export function isModelNotFound(error) {
  const status = Number(error?.status ?? error?.response?.status);
  return status === 404 || /models\/\S+ is not found|is not supported for generateContent/i.test(errorText(error));
}

/** The model is busy or rate-limited right now (429, 500, 503): try the next model. */
export function isBusyOrQuotaError(error) {
  const text = errorText(error);
  const status = Number(error?.status ?? error?.response?.status);
  return (
    [429, 500, 503].includes(status) ||
    /\b(429|500|503)\b|RESOURCE_EXHAUSTED|UNAVAILABLE|quota|high demand|overloaded|rate limit/i.test(text)
  );
}

const shortReason = (error) =>
  isDailyQuotaError(error)
    ? "daily quota used up"
    : /No reply within/.test(errorText(error))
      ? "no reply in time"
      : /503|UNAVAILABLE|high demand|overloaded/i.test(errorText(error))
        ? "busy"
        : "rate limited";

/** Rejects with a "busy" (503) error if the call takes longer than `ms`, and aborts it when possible. */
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
 * Creates one chat model per model name (once, at start-up) and a runner that tries
 * them in order. `createModel` can be replaced in tests.
 */
export function createModelPool({
  apiKey,
  models,
  temperature = 0,
  tag = "model",
  timeoutMs = 60000,
  createModel = (model) => new ChatGoogle({ model, apiKey, temperature, maxRetries: 1 }),
}) {
  if (!Array.isArray(models) || models.length === 0) throw new Error("At least one model is required.");
  const instances = new Map(models.map((name) => [name, createModel(name)]));
  const exhausted = new Set();

  /**
   * Runs `call(chatModel, name, signal)` with the first model that works.
   * A model that does not answer within `timeoutMs` counts as busy.
   */
  async function run(call) {
    let lastError;
    for (const name of models) {
      if (exhausted.has(name)) continue;
      try {
        const result = await withTimeout((signal) => call(instances.get(name), name, signal), timeoutMs);
        console.log(`[${tag}] reply from ${name}`);
        return result;
      } catch (error) {
        const notFound = isModelNotFound(error);
        if (!notFound && !isBusyOrQuotaError(error)) throw error;
        if (notFound || isDailyQuotaError(error)) exhausted.add(name);
        console.warn(`[${tag}] ${name} unavailable (${notFound ? "model not found" : shortReason(error)}), trying the next model`);
        lastError = error;
      }
    }
    throw lastError ?? new Error("All configured Gemini models are out of quota for today.");
  }

  return {
    primary: instances.get(models[0]),
    run,
    /** For plain calls: pool.invoke(messages). */
    invoke: (messages, options) => run((model, _name, signal) => model.invoke(messages, { ...options, signal })),
    /** For agents: wraps every model call made by createAgent. */
    middleware: () =>
      createMiddleware({
        name: "geminiModelFallback",
        wrapModelCall: (request, handler) => run((model) => handler({ ...request, model })),
      }),
    exhaustedModels: () => [...exhausted],
  };
}
