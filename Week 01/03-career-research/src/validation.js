const LIMITS = Object.freeze({ targetRole: 100, experienceLevel: 50, location: 100, skill: 50, skills: 40 });
export const DEFAULT_WEEKS = 4;
export const MAX_WEEKS = 24;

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

function readSkills(value, errors) {
  if (!Array.isArray(value)) {
    errors.push("currentSkills is required and must be an array of strings (an empty array is allowed).");
    return undefined;
  }
  if (value.length > LIMITS.skills) {
    errors.push(`currentSkills must contain at most ${LIMITS.skills} items.`);
    return undefined;
  }
  const skills = [];
  value.forEach((skill, index) => {
    if (typeof skill !== "string" || skill.trim() === "") {
      errors.push(`currentSkills[${index}] must be a non-empty string.`);
    } else if (skill.trim().length > LIMITS.skill) {
      errors.push(`currentSkills[${index}] must be at most ${LIMITS.skill} characters.`);
    } else if (!skills.some((s) => s.toLowerCase() === skill.trim().toLowerCase())) {
      skills.push(skill.trim()); // de-duplicate case-insensitively
    }
  });
  return skills;
}

/**
 * Validates the body of POST /career/analyze.
 * weeksAvailable is optional (bonus): an integer between 1 and MAX_WEEKS, default 4.
 */
export function validateCareerRequest(body) {
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, errors: ["Request body must be a JSON object."] };
  }

  const errors = [];
  const targetRole = readString("targetRole", body.targetRole, LIMITS.targetRole, errors);
  const currentSkills = readSkills(body.currentSkills, errors);
  const experienceLevel = readString("experienceLevel", body.experienceLevel, LIMITS.experienceLevel, errors);
  const location = readString("location", body.location, LIMITS.location, errors);

  let weeksAvailable = DEFAULT_WEEKS;
  if (body.weeksAvailable !== undefined && body.weeksAvailable !== null) {
    if (!Number.isInteger(body.weeksAvailable) || body.weeksAvailable < 1 || body.weeksAvailable > MAX_WEEKS) {
      errors.push(`weeksAvailable must be an integer between 1 and ${MAX_WEEKS}.`);
    } else {
      weeksAvailable = body.weeksAvailable;
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { targetRole, currentSkills, experienceLevel, location, weeksAvailable } };
}
