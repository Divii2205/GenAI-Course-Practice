// Chat state tests (no browser needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initialState, addChat, selectChat, addUserMessage, addReply, markFailed, deleteChat, activeChat, titleFrom, NEW_TITLE,
} from "../src/services/chatState.js";

test("a new chat has its own id and an empty transcript", () => {
  let s = initialState("A");
  s = addUserMessage(s, "A", "u1", "hello");
  s = addChat(s, "B");
  assert.equal(s.activeId, "B");
  assert.deepEqual(activeChat(s).messages, []);
  assert.deepEqual(s.order, ["B", "A"]);
  assert.equal(s.chats.A.messages.length, 1, "chat A is untouched");
});

test("switching back restores the right transcript", () => {
  let s = addUserMessage(initialState("A"), "A", "u1", "about React");
  s = addChat(s, "B");
  s = selectChat(s, "A");
  assert.equal(activeChat(s).messages[0].text, "about React");
  assert.equal(selectChat(s, "missing"), s, "unknown ids are ignored");
});

test("a reply is added to the chat that sent the request, even after switching", () => {
  let s = addUserMessage(initialState("A"), "A", "u1", "question in A");
  s = addChat(s, "B"); // user moved to B while A was waiting
  s = addReply(s, "A", "u1", "r1", "answer for A");
  assert.deepEqual(s.chats.A.messages.map((m) => [m.role, m.status]), [["user", "sent"], ["assistant", "sent"]]);
  assert.deepEqual(s.chats.B.messages, []);
});

test("a failed request shows an error and never a made-up assistant reply", () => {
  let s = addUserMessage(initialState("A"), "A", "u1", "question");
  s = markFailed(s, "A", "u1", "The AI tutor is unavailable right now.");
  assert.equal(s.chats.A.error, "The AI tutor is unavailable right now.");
  assert.deepEqual(s.chats.A.messages.map((m) => [m.role, m.status]), [["user", "failed"]]);
});

test("the title comes from the first question only", () => {
  let s = initialState("A");
  assert.equal(activeChat(s).title, NEW_TITLE);
  s = addUserMessage(s, "A", "u1", "Explain   closures please");
  s = addUserMessage(s, "A", "u2", "Another question");
  assert.equal(activeChat(s).title, "Explain closures please");
  assert.equal(titleFrom("x".repeat(60)).length, 40);
});

test("functions never change the state they are given", () => {
  const s = initialState("A");
  const frozen = JSON.stringify(s);
  addUserMessage(s, "A", "u1", "hi");
  addChat(s, "B");
  assert.equal(JSON.stringify(s), frozen);
});

test("bonus: saved chats are added after a refresh and filled when opened", async () => {
  const { addSavedChats, setSavedMessages } = await import("../src/services/chatState.js");
  let s = initialState("fresh");
  s = addSavedChats(s, [{ id: "old-1", title: "React hooks" }, { id: "fresh", title: "dup ignored" }]);
  assert.deepEqual(s.order, ["fresh", "old-1"]);
  assert.equal(s.chats["old-1"].loaded, false);
  s = setSavedMessages(s, "old-1", [{ role: "user", content: "Q" }, { role: "assistant", content: "A" }]);
  assert.deepEqual(s.chats["old-1"].messages.map((m) => [m.role, m.text]), [["user", "Q"], ["assistant", "A"]]);
  assert.equal(s.chats["old-1"].loaded, true);
  assert.equal(s.chats.fresh.title, NEW_TITLE, "the chat already on the page is not replaced");
});

test("bonus: deleting a chat removes it locally and picks another one", () => {
  let s = addChat(initialState("A"), "B");
  s = deleteChat(s, "B", "C");
  assert.deepEqual(s.order, ["A"]);
  assert.equal(s.activeId, "A");
  s = deleteChat(s, "A", "C");
  assert.deepEqual(s.order, ["C"], "deleting the last chat starts a fresh one");
  assert.equal(addReply(s, "A", "u1", "r1", "late reply"), s, "a late reply for a deleted chat is dropped");
});
