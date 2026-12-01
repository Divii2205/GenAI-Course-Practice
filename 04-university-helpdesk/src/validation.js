export const MAX_PROMPT_LENGTH = 1000;

/** Validates the body of a chat request: { "prompt": "<non-empty string>" }. */
export function validatePromptRequest(body) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, errors: ["Request body must be a JSON object."] };
  }
  if (typeof body.prompt !== "string") {
    return { ok: false, errors: ["prompt is required and must be a string."] };
  }
  const prompt = body.prompt.trim();
  if (prompt.length === 0) {
    return { ok: false, errors: ["prompt must not be empty."] };
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return { ok: false, errors: [`prompt must be at most ${MAX_PROMPT_LENGTH} characters.`] };
  }
  return { ok: true, value: { prompt } };
}
