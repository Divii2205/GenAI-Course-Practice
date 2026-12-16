// Bonus: dependency-free unit tests for the memory service (Node's own test runner).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHistory } from "../services/history/index.js";

test("map: each conversation id has its own history, oldest first", () => {
  const h = createHistory("map");
  h.saveTurn("chat-a", "I like JavaScript", "Noted: JavaScript.");
  h.saveTurn("chat-b", "I like Python", "Noted: Python.");
  h.saveTurn("chat-a", "Which language?", "JavaScript.");
  assert.deepEqual(h.get("chat-a").map((m) => m.content), ["I like JavaScript", "Noted: JavaScript.", "Which language?", "JavaScript."]);
  assert.deepEqual(h.get("chat-a").map((m) => m.role), ["user", "assistant", "user", "assistant"]);
  assert.equal(h.get("chat-b").length, 2);
});

test("map: an unseen id simply has empty history", () => {
  assert.deepEqual(createHistory("map").get("never-used"), []);
});

test("map: get returns a copy, so callers cannot change stored history", () => {
  const h = createHistory("map");
  h.saveTurn("a", "q", "r");
  h.get("a").push({ role: "user", content: "sneaky" });
  h.get("a")[0].content = "changed";
  assert.equal(h.size("a"), 2);
  assert.equal(h.get("a")[0].content, "q");
});

test("map: clearing one conversation leaves the others alone", () => {
  const h = createHistory("map");
  h.saveTurn("a", "q1", "r1");
  h.saveTurn("b", "q2", "r2");
  assert.equal(h.clear("a"), true);
  assert.deepEqual(h.get("a"), []);
  assert.equal(h.get("b").length, 2);
  assert.equal(h.clear("a"), false, "clearing again reports nothing was there");
});

test("array: one global list leaks every chat into every other chat (the risk)", () => {
  const h = createHistory("array");
  h.saveTurn("chat-a", "My preferred language is JavaScript", "OK");
  // chat-b has never spoken, yet it "sees" chat-a's private message:
  assert.equal(h.get("chat-b")[0].content, "My preferred language is JavaScript");
  h.clear("chat-b");
  assert.equal(h.get("chat-a").length, 0, "clearing chat-b also wiped chat-a");
});

test("stateless: nothing is ever remembered", () => {
  const h = createHistory("stateless");
  h.saveTurn("a", "q", "r");
  assert.deepEqual(h.get("a"), []);
});

test("unknown mode is rejected", () => {
  assert.throws(() => createHistory("database"), /HISTORY_MODE/);
});
