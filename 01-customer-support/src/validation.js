import { ALLOWED_TONES } from "./policies.js";

const MAX_LENGTH = Object.freeze({ customerName: 100, complaint: 2000 });

function readString(field, value, maxLength, errors) {
  if (typeof value !== "string") {
    errors.push(`${field} is required and must be a string.`);
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    errors.push(`${field} must not be empty.`);
    return undefined;
  }
  if (trimmed.length > maxLength) {
    errors.push(`${field} must be at most ${maxLength} characters.`);
    return undefined;
  }
  return trimmed;
}

/**
 * Validates the body of POST /support/reply.
 * Returns { ok: true, value } with trimmed/normalised fields, or { ok: false, errors }.
 */
export function validateSupportRequest(body) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, errors: ["Request body must be a JSON object."] };
  }

  const errors = [];
  const customerName = readString("customerName", body.customerName, MAX_LENGTH.customerName, errors);
  const complaint = readString("complaint", body.complaint, MAX_LENGTH.complaint, errors);

  let tone;
  if (typeof body.tone !== "string" || body.tone.trim() === "") {
    errors.push(`tone is required and must be one of: ${ALLOWED_TONES.join(", ")}.`);
  } else {
    tone = body.tone.trim().toLowerCase();
    if (!ALLOWED_TONES.includes(tone)) {
      errors.push(`tone must be one of: ${ALLOWED_TONES.join(", ")}.`);
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { customerName, complaint, tone } };
}
