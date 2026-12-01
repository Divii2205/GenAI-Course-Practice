export const MAX_PROMPT_LENGTH = 1000;

/**
 * Validates { "prompt": string, "authorizeExpenseChanges"?: boolean }.
 * authorizeExpenseChanges (bonus) is the explicit user authorization for add_expense.
 */
export function validateExpenseRequest(body) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, errors: ["Request body must be a JSON object."] };
  }

  const errors = [];
  let prompt;
  if (typeof body.prompt !== "string") {
    errors.push("prompt is required and must be a string.");
  } else if (body.prompt.trim() === "") {
    errors.push("prompt must not be empty.");
  } else if (body.prompt.trim().length > MAX_PROMPT_LENGTH) {
    errors.push(`prompt must be at most ${MAX_PROMPT_LENGTH} characters.`);
  } else {
    prompt = body.prompt.trim();
  }

  if (body.authorizeExpenseChanges !== undefined && typeof body.authorizeExpenseChanges !== "boolean") {
    errors.push("authorizeExpenseChanges must be a boolean when provided.");
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { prompt, authorizeExpenseChanges: body.authorizeExpenseChanges === true } };
}
