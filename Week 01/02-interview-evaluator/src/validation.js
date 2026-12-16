const LIMITS = Object.freeze({
  topic: 100,
  difficulty: 50,
  question: 1000,
  candidateAnswer: 5000,
  referenceAnswer: 5000,
});

const REQUIRED_FIELDS = ["topic", "difficulty", "question", "candidateAnswer"];

function readString(field, value, errors) {
  if (typeof value !== "string") {
    errors.push(`${field} is required and must be a string.`);
    return undefined;
  }
  const trimmed = value.trim();
  // Whitespace-only text is treated as empty: there is nothing to evaluate.
  if (trimmed.length === 0) {
    errors.push(`${field} must not be empty.`);
    return undefined;
  }
  if (trimmed.length > LIMITS[field]) {
    errors.push(`${field} must be at most ${LIMITS[field]} characters.`);
    return undefined;
  }
  return trimmed;
}

/**
 * Validates the body of POST /interview/evaluate.
 * referenceAnswer is optional (bonus) but, when present, must be a non-empty string.
 */
export function validateEvaluationRequest(body) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, errors: ["Request body must be a JSON object."] };
  }

  const errors = [];
  const value = {};
  for (const field of REQUIRED_FIELDS) {
    value[field] = readString(field, body[field], errors);
  }
  if (body.referenceAnswer !== undefined && body.referenceAnswer !== null) {
    value.referenceAnswer = readString("referenceAnswer", body.referenceAnswer, errors);
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value };
}
