/** Small, testable helpers for the practice pages. */

export const LEVELS = ["Beginner", "Intermediate", "Advanced"];
export const RUBRICS = [
  { value: "conceptual", label: "Conceptual interview" },
  { value: "coding", label: "Coding interview" },
];

/** Turns "1. a\n2. b" into ["a", "b"]. Lines that are not numbered are ignored. */
export function questionsFrom(text) {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*\d+[.)]\s*(.+)$/)?.[1]?.trim())
    .filter(Boolean);
}

/** "React, Hooks , ,JS" -> ["React", "Hooks", "JS"] */
export function parseTopics(text) {
  return [...new Set(String(text).split(",").map((t) => t.trim()).filter(Boolean))];
}

/** Returns an error message for the profile form, or "". */
export function profileProblem({ role, experienceLevel, topics }) {
  if (!role.trim()) return "Please enter a role.";
  if (!LEVELS.includes(experienceLevel)) return "Please choose an experience level.";
  if (parseTopics(topics).length === 0) return "Please enter at least one topic.";
  return "";
}

/** True for a whole number from 1 to 10. */
export function validCount(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 10;
}
