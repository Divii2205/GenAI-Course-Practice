import { universityInformation } from "./data.js";

/**
 * Common alternative spellings mapped to the canonical topic names.
 * The LLM chooses the topic semantically; this only absorbs small wording differences.
 */
const TOPIC_ALIASES = Object.freeze({
  exam: "examination",
  exams: "examination",
  examinations: "examination",
  "end-term exams": "examination",
  "end term exams": "examination",
  fee: "fees",
  "fee payment": "fees",
  "semester fee": "fees",
  "semester fees": "fees",
  "library hours": "library",
  "library timings": "library",
  assignment: "assignments",
  "late submission": "assignments",
  "late submissions": "assignments",
  scholarships: "scholarship",
  "merit scholarship": "scholarship",
  "attendance requirement": "attendance",
});

export const AVAILABLE_TOPICS = Object.freeze(universityInformation.map((entry) => entry.topic));

/** Lower-cases, trims and collapses internal whitespace. */
export function normalizeTopic(topic) {
  return String(topic).trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Looks up one topic in the university data.
 * Returns { found: true, topic, information } or a not-found result listing the available topics.
 */
export function getUniversityInformation(topic, data = universityInformation) {
  const normalized = normalizeTopic(topic);
  const canonical = TOPIC_ALIASES[normalized] ?? normalized;
  const entry = data.find((item) => item.topic === canonical);

  if (!entry) {
    return {
      found: false,
      requestedTopic: normalized,
      message: "No university information is available for this topic.",
      availableTopics: data.map((item) => item.topic),
    };
  }
  return { found: true, topic: entry.topic, information: entry.information };
}
