// Client helper tests (no browser needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { questionsFrom, parseTopics, profileProblem, validCount } from "../src/services/practice.js";

test("numbered questions are split into a list", () => {
  assert.deepEqual(questionsFrom("1. What is a closure?\n2) Explain the event loop.\nNot a question"), [
    "What is a closure?",
    "Explain the event loop.",
  ]);
  assert.deepEqual(questionsFrom(""), []);
});

test("topics are trimmed, de-duplicated and blanks removed", () => {
  assert.deepEqual(parseTopics("React, Hooks , ,React"), ["React", "Hooks"]);
});

test("profile form problems are found before calling the API", () => {
  assert.match(profileProblem({ role: " ", experienceLevel: "Beginner", topics: "JS" }), /role/);
  assert.match(profileProblem({ role: "Dev", experienceLevel: "Expert", topics: "JS" }), /experience/);
  assert.match(profileProblem({ role: "Dev", experienceLevel: "Beginner", topics: " , " }), /topic/);
  assert.equal(profileProblem({ role: "Dev", experienceLevel: "Beginner", topics: "JS" }), "");
});

test("question count must be a whole number from 1 to 10", () => {
  assert.equal(validCount(5), true);
  assert.equal(validCount("10"), true);
  for (const bad of [0, 11, 2.5, "", "abc"]) assert.equal(validCount(bad), false);
});
