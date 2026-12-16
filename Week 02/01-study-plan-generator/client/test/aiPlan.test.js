// Client helper tests (no browser needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { isPreviewStale, draftProblem, confirmBody, errorMessage, MAX_PLAN_TEXT } from "../src/services/aiPlan.js";

const preview = { goalId: "g1", goalVersion: "2026-12-16T10:00:00.000Z", previewId: "p1", generatedPlan: "Day 1" };

test("a preview is stale when its goal was edited or deleted", () => {
  assert.equal(isPreviewStale(null, []), false);
  assert.equal(isPreviewStale(preview, [{ _id: "g1", updatedAt: preview.goalVersion }]), false);
  assert.equal(isPreviewStale(preview, [{ _id: "g1", updatedAt: "2026-12-16T11:00:00.000Z" }]), true);
  assert.equal(isPreviewStale(preview, []), true);
});

test("blank or too-long drafts are stopped before sending", () => {
  assert.match(draftProblem("   "), /empty/);
  assert.match(draftProblem("x".repeat(MAX_PLAN_TEXT + 1)), /at most/);
  assert.equal(draftProblem("Day 1: Hooks"), "");
});

test("confirm sends the approved text with the preview's version and id", () => {
  assert.deepEqual(confirmBody(preview, "Edited plan"), {
    goalId: "g1",
    goalVersion: preview.goalVersion,
    previewId: "p1",
    generatedPlan: "Edited plan",
  });
});

test("each error status gets a clear message", () => {
  assert.match(errorMessage({ status: 409 }), /preview again/);
  assert.match(errorMessage({ status: 502 }), /AI could not/);
  assert.equal(errorMessage({ status: 400, message: "The goal's deadline has already passed." }), "The goal's deadline has already passed.");
});
