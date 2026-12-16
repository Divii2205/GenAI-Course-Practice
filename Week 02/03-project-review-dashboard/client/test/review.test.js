// Client helper tests (no browser needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCriteria, canApprove, reviewLabel } from "../src/services/review.js";

test("criteria lines become name/description pairs", () => {
  assert.deepEqual(parseCriteria("Functionality: Endpoints work\n\nValidation: Bad input rejected").criteria, [
    { name: "Functionality", description: "Endpoints work" },
    { name: "Validation", description: "Bad input rejected" },
  ]);
  assert.match(parseCriteria("").error, /at least one/);
  assert.match(parseCriteria("No colon here").error, /Name: description/);
  assert.match(parseCriteria(Array.from({ length: 11 }, (_, i) => `C${i}: d`).join("\n")).error, /at most 10/);
});

test("only drafts of a not-yet-approved submission can be approved", () => {
  const draft = { _id: "a", status: "draft" };
  const approved = { _id: "b", status: "approved" };
  assert.equal(canApprove(draft, [draft]), true);
  assert.equal(canApprove(draft, [draft, approved]), false);
  assert.equal(canApprove(approved, [approved]), false);
  assert.equal(reviewLabel(draft, [draft, approved]), "Comparison draft");
  assert.equal(reviewLabel(approved, [approved]), "Approved");
});
